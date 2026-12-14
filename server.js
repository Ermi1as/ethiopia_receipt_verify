require("dotenv").config();
const express = require("express");
const crypto = require("crypto");
const path = require("path");

const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

const PORT = process.env.PORT || 3000;
const JWT_LIKE_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");
const UPSTREAM_PROVIDER = (process.env.UPSTREAM_PROVIDER || "auto").toLowerCase(); // "birrverify" | "verify_et" | "demo"
const BIRRVERIFY_API_KEY = process.env.BIRRVERIFY_API_KEY || "";
const VERIFY_ET_API_KEY = process.env.VERIFY_ET_API_KEY || "";

// Supported Ethiopian banks & mobile money wallets (can be extended with any bank code)
const PROVIDERS = [
  { id: "telebirr", name: "telebirr", type: "wallet", fields: ["reference", "receipt_url"], notes: "Transaction number or official receipt QR link" },
  { id: "cbe", name: "Commercial Bank of Ethiopia (CBE)", type: "bank", fields: ["reference", "receipt_url", "account_number"], notes: "Receipt ID / mbreciept link or legacy FT + account" },
  { id: "cbe-birr", name: "CBE Birr", type: "wallet", fields: ["reference", "receipt_url", "phone"], notes: "Reference / QR link or phone number" },
  { id: "awash-bank", name: "Awash Bank", type: "bank", fields: ["receipt_url", "reference"], notes: "Official receipt link from QR or reference" },
  { id: "boa", name: "Bank of Abyssinia (BOA)", type: "bank", fields: ["reference", "receipt_url", "account_number"], notes: "Reference + sender/receiver account digits as required" },
  { id: "dashen-bank", name: "Dashen Bank", type: "bank", fields: ["reference", "receipt_url"], notes: "Transaction reference or receipt link" },
  { id: "m-pesa", name: "M-PESA Ethiopia", type: "wallet", fields: ["reference", "receipt_url"], notes: "Transaction code or receipt link" },
  { id: "coopay-ebirr", name: "Coopay-Ebirr", type: "wallet", fields: ["reference", "receipt_url"], notes: "Transaction reference or receipt link" },
  { id: "wegagen-bank", name: "Wegagen Bank", type: "bank", fields: ["reference", "receipt_url"], notes: "Transaction reference or receipt link" },
  { id: "zemen-bank", name: "Zemen Bank", type: "bank", fields: ["reference", "receipt_url"], notes: "Transaction reference or receipt link" },
  { id: "hibret-bank", name: "Hibret Bank", type: "bank", fields: ["reference", "receipt_url"], notes: "Transaction reference or receipt link" },
  { id: "nib-bank", name: "Nib International Bank", type: "bank", fields: ["reference", "receipt_url"], notes: "Transaction reference or receipt link" },
  { id: "abyssinia-other-banks", name: "Other Ethiopian Banks (46+ Banks Registry)", type: "bank", fields: ["reference", "receipt_url", "account_number"], notes: "Normalized verification route for additional Ethiopian banks" }
];

// In-memory store (replace with Supabase Postgres queries for multi-instance production)
const state = {
  users: new Map(), // email -> user record
  tokens: new Map(), // bearerToken -> email
  apiKeys: new Map(), // keyHash -> key record
  logs: []
};

function hashSecret(val) {
  return crypto.createHash("sha256").update(String(val)).digest("hex");
}

function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(String(pw), salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(pw, stored) {
  const [salt, keyHex] = String(stored).split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(String(pw), salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  return derived.length === keyBuf.length && crypto.timingSafeEqual(derived, keyBuf);
}

function issueSessionToken(email) {
  const payload = `${email}.${Date.now()}.${crypto.randomBytes(12).toString("hex")}`;
  const sig = crypto.createHmac("sha256", JWT_LIKE_SECRET).update(payload).digest("hex");
  const token = `${Buffer.from(payload).toString("base64url")}.${sig}`;
  state.tokens.set(token, email);
  return token;
}

function requireUser(req, res, next) {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token || !state.tokens.has(token)) {
    return res.status(401).json({ ok: false, error: "Unauthorized session token." });
  }
  const email = state.tokens.get(token);
  const user = state.users.get(email);
  if (!user) {
    return res.status(401).json({ ok: false, error: "Account not found." });
  }
  req.user = user;
  next();
}

function requireApiKey(req, res, next) {
  const headerKey = req.headers["x-api-key"];
  const auth = req.headers.authorization || "";
  const bearerKey = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  const rawKey = String(headerKey || bearerKey || "").trim();

  if (!rawKey) {
    return res.status(401).json({ ok: false, error: "Missing API key. Send X-API-Key header." });
  }

  const keyHash = hashSecret(rawKey);
  const keyRec = state.apiKeys.get(keyHash);
  if (!keyRec || keyRec.status !== "active") {
    return res.status(401).json({ ok: false, error: "Invalid or revoked API key." });
  }

  const user = state.users.get(keyRec.email);
  if (!user || !user.isVerified) {
    return res.status(403).json({ ok: false, error: "Account is not verified to use API keys." });
  }

  if (user.usedThisMonth >= user.monthlyQuota) {
    return res.status(429).json({ ok: false, error: "Monthly verification quota reached." });
  }

  keyRec.lastUsedAt = new Date().toISOString();
  req.user = user;
  req.apiKeyRec = keyRec;
  next();
}

function sanitizeUser(user) {
  const keys = Array.from(state.apiKeys.values())
    .filter(k => k.email === user.email)
    .map(k => ({
      id: k.id,
      label: k.label,
      prefix: k.prefix,
      status: k.status,
      createdAt: k.createdAt,
      lastUsedAt: k.lastUsedAt
    }));
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    phone: user.phone,
    isVerified: user.isVerified,
    verificationCodeHint: user.verificationCode,
    monthlyQuota: user.monthlyQuota,
    usedThisMonth: user.usedThisMonth,
    remaining: Math.max(0, user.monthlyQuota - user.usedThisMonth),
    apiKeys: keys
  };
}

// --- Auth & Verification Endpoints ---
app.post("/api/auth/register", (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const fullName = String(req.body.fullName || "").trim();
  const phone = String(req.body.phone || "").trim();

  if (!email || !password || password.length < 6) {
    return res.status(400).json({ ok: false, error: "Valid email and password (min 6 chars) required." });
  }
  if (state.users.has(email)) {
    return res.status(409).json({ ok: false, error: "Email already registered. Please log in." });
  }

  const code = String(crypto.randomInt(100000, 999999));
  const user = {
    id: crypto.randomUUID(),
    email,
    fullName: fullName || email.split("@")[0],
    phone,
    passwordHash: hashPassword(password),
    isVerified: false,
    verificationCode: code,
    monthlyQuota: 250,
    usedThisMonth: 0,
    createdAt: new Date().toISOString()
  };
  state.users.set(email, user);
  const sessionToken = issueSessionToken(email);
  return res.json({ ok: true, token: sessionToken, user: sanitizeUser(user), demoOtp: code });
});

app.post("/api/auth/login", (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const user = state.users.get(email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ ok: false, error: "Invalid email or password." });
  }
  const sessionToken = issueSessionToken(email);
  return res.json({ ok: true, token: sessionToken, user: sanitizeUser(user) });
});

app.get("/api/auth/me", requireUser, (req, res) => {
  return res.json({ ok: true, user: sanitizeUser(req.user) });
});

app.post("/api/auth/verify-account", requireUser, (req, res) => {
  const code = String(req.body.code || "").trim();
  if (!code || code !== req.user.verificationCode) {
    return res.status(400).json({ ok: false, error: "Invalid verification code." });
  }
  req.user.isVerified = true;
  return res.json({ ok: true, user: sanitizeUser(req.user) });
});

// --- API Key Management Endpoints ---
app.post("/api/keys", requireUser, (req, res) => {
  if (!req.user.isVerified) {
    return res.status(403).json({ ok: false, error: "Verify your account first before generating an API key." });
  }
  const label = String(req.body.label || "Production Key").trim().slice(0, 60);
  const randomPart = crypto.randomBytes(24).toString("base64url");
  const rawKey = `fyd_live_${randomPart}`;
  const keyHash = hashSecret(rawKey);
  const id = crypto.randomUUID();

  const record = {
    id,
    email: req.user.email,
    label,
    prefix: rawKey.slice(0, 16) + "...",
    keyHash,
    status: "active",
    createdAt: new Date().toISOString(),
    lastUsedAt: null
  };
  state.apiKeys.set(keyHash, record);

  // Return raw API key ONCE upon creation
  return res.json({
    ok: true,
    apiKey: rawKey,
    keyMeta: {
      id: record.id,
      label: record.label,
      prefix: record.prefix,
      status: record.status,
      createdAt: record.createdAt
    },
    user: sanitizeUser(req.user)
  });
});

app.post("/api/keys/:id/revoke", requireUser, (req, res) => {
  const keyId = req.params.id;
  let found = null;
  for (const rec of state.apiKeys.values()) {
    if (rec.id === keyId && rec.email === req.user.email) {
      rec.status = "revoked";
      found = rec;
      break;
    }
  }
  if (!found) {
    return res.status(404).json({ ok: false, error: "API key not found." });
  }
  return res.json({ ok: true, user: sanitizeUser(req.user) });
});

// --- Public / Key-Protected Verification API ---
app.get("/api/v1/providers", (_req, res) => {
  res.json({ ok: true, count: PROVIDERS.length, providers: PROVIDERS });
});

app.get("/api/v1/usage", requireApiKey, (req, res) => {
  res.json({
    ok: true,
    plan: "starter",
    limit: req.user.monthlyQuota,
    used: req.user.usedThisMonth,
    remaining: Math.max(0, req.user.monthlyQuota - req.user.usedThisMonth)
  });
});

app.post("/api/v1/verify", requireApiKey, async (req, res) => {
  const bank = String(req.body.bank || "").trim().toLowerCase();
  const reference = String(req.body.reference || req.body.transactionNumber || "").trim();
  const receiptUrl = String(req.body.receipt_url || req.body.receiptUrl || "").trim();
  const accountOrPhone = String(req.body.account_number || req.body.accountNumber || req.body.phone || "").trim();

  if (!bank || (!reference && !receiptUrl)) {
    return res.status(422).json({
      ok: false,
      error: "Provide 'bank' and at least one of 'reference' or 'receipt_url'."
    });
  }

  // Check duplicate check within this user's prior verifications
  const duplicate = state.logs.find(
    l => l.userEmail === req.user.email &&
         l.provider === bank &&
         ((reference && l.reference.toUpperCase() === reference.toUpperCase()) ||
          (receiptUrl && l.receiptUrl === receiptUrl))
  );

  let resultData;
  try {
    if ((UPSTREAM_PROVIDER === "birrverify" || UPSTREAM_PROVIDER === "auto") && BIRRVERIFY_API_KEY) {
      const upstreamRes = await fetch("https://api.birrverify.com/api/v1/verify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-API-Key": BIRRVERIFY_API_KEY
        },
        body: JSON.stringify({
          bank,
          ...(reference ? { reference } : {}),
          ...(receiptUrl ? { receipt_url: receiptUrl } : {}),
          ...(accountOrPhone ? { account_number: accountOrPhone, phone: accountOrPhone } : {})
        })
      });
      const json = await upstreamRes.json();
      resultData = {
        mode: "upstream_birrverify",
        httpStatus: upstreamRes.status,
        duplicate: Boolean(duplicate),
        firstCheckedAt: duplicate ? duplicate.createdAt : null,
        upstream: json
      };
    } else if ((UPSTREAM_PROVIDER === "verify_et" || UPSTREAM_PROVIDER === "auto") && VERIFY_ET_API_KEY) {
      const upstreamRes = await fetch("https://verify.et/api/verify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": VERIFY_ET_API_KEY
        },
        body: JSON.stringify({
          bank,
          ...(reference ? { reference } : {}),
          ...(receiptUrl ? { receiptUrl } : {}),
          ...(accountOrPhone ? { accountNumber: accountOrPhone } : {})
        })
      });
      const json = await upstreamRes.json();
      resultData = {
        mode: "upstream_verify_et",
        httpStatus: upstreamRes.status,
        duplicate: Boolean(duplicate),
        firstCheckedAt: duplicate ? duplicate.createdAt : null,
        upstream: json
      };
    } else {
      // Structured gateway response when no upstream provider key is configured yet
      const cleanRef = (reference || receiptUrl).replace(/\s+/g, "");
      resultData = {
        mode: "gateway_ready",
        verified: cleanRef.length >= 6,
        checkStatus: duplicate ? "already_checked" : "receipt_ready",
        duplicate: Boolean(duplicate),
        firstCheckedAt: duplicate ? duplicate.createdAt : null,
        bank,
        reference: reference || null,
        receipt_url: receiptUrl || null,
        note: "Set BIRRVERIFY_API_KEY or VERIFY_ET_API_KEY in .env to forward live checks to an upstream provider."
      };
    }
  } catch (err) {
    return res.status(502).json({
      ok: false,
      error: "Upstream verification gateway error.",
      detail: err.message
    });
  }

  req.user.usedThisMonth += 1;
  const logEntry = {
    id: crypto.randomUUID(),
    userEmail: req.user.email,
    keyId: req.apiKeyRec.id,
    provider: bank,
    reference: reference || receiptUrl,
    receiptUrl: receiptUrl || null,
    accountOrPhone: accountOrPhone || null,
    duplicate: Boolean(duplicate),
    createdAt: new Date().toISOString()
  };
  state.logs.unshift(logEntry);
  if (state.logs.length > 200) state.logs.pop();

  return res.json({
    ok: true,
    verification: resultData,
    usage: {
      limit: req.user.monthlyQuota,
      used: req.user.usedThisMonth,
      remaining: Math.max(0, req.user.monthlyQuota - req.user.usedThisMonth)
    }
  });
});

app.get("/api/logs", requireUser, (req, res) => {
  const userLogs = state.logs.filter(l => l.userEmail === req.user.email).slice(0, 30);
  res.json({ ok: true, logs: userLogs });
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Receipt Verify API Portal running at http://localhost:${PORT}`);
});
