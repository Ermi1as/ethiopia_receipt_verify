require("dotenv").config();
const express = require("express");
const crypto = require("crypto");
const path = require("path");

const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

const PORT = process.env.PORT || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");
const UPSTREAM_PROVIDER = (process.env.UPSTREAM_PROVIDER || "auto").toLowerCase();
const BIRRVERIFY_API_KEY = process.env.BIRRVERIFY_API_KEY || "";
const VERIFY_ET_API_KEY = process.env.VERIFY_ET_API_KEY || "";
const BOT_TOKEN = process.env.BOT_TOKEN || "";
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || "";

const PROVIDERS = [
  { id: "telebirr", name: "telebirr", type: "wallet" },
  { id: "cbe", name: "Commercial Bank of Ethiopia (CBE)", type: "bank" },
  { id: "cbe-birr", name: "CBE Birr", type: "wallet" },
  { id: "awash-bank", name: "Awash Bank", type: "bank" },
  { id: "boa", name: "Bank of Abyssinia (BOA)", type: "bank" },
  { id: "dashen-bank", name: "Dashen Bank", type: "bank" },
  { id: "m-pesa", name: "M-PESA Ethiopia", type: "wallet" },
  { id: "coopay-ebirr", name: "Coopay-Ebirr", type: "wallet" },
  { id: "wegagen-bank", name: "Wegagen Bank", type: "bank" },
  { id: "zemen-bank", name: "Zemen Bank", type: "bank" },
  { id: "hibret-bank", name: "Hibret Bank", type: "bank" },
  { id: "nib-bank", name: "Nib International Bank", type: "bank" },
  { id: "other-ethiopian-banks", name: "Other Ethiopian Banks", type: "bank" }
];

const state = {
  users: new Map(),
  tokens: new Map(),
  apiKeys: new Map(),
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
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("hex");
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
  if (!user) return res.status(401).json({ ok: false, error: "Account not found." });
  req.user = user;
  next();
}

function requireApiKey(req, res, next) {
  const headerKey = req.headers["x-api-key"];
  const auth = req.headers.authorization || "";
  const bearerKey = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  const rawKey = String(headerKey || bearerKey || "").trim();

  if (!rawKey) {
    return res.status(401).json({ ok: false, error: "Missing API key." });
  }

  const keyRec = state.apiKeys.get(hashSecret(rawKey));
  if (!keyRec || keyRec.status !== "active") {
    return res.status(401).json({ ok: false, error: "Invalid or revoked API key." });
  }

  const user = state.users.get(keyRec.email);
  if (!user || !user.isVerified) {
    return res.status(403).json({ ok: false, error: "Account is not verified." });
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

async function runVerification({ user, apiKeyRec, bank, reference, receiptUrl, accountOrPhone }) {
  const normBank = String(bank || "").trim().toLowerCase();
  const ref = String(reference || "").trim();
  const url = String(receiptUrl || "").trim();
  const acct = String(accountOrPhone || "").trim();

  if (!normBank || (!ref && !url)) {
    return { httpStatus: 422, body: { ok: false, error: "Provide 'bank' and 'reference' or 'receipt_url'." } };
  }

  const duplicate = state.logs.find(
    l => l.userEmail === user.email &&
         l.provider === normBank &&
         ((ref && l.reference.toUpperCase() === ref.toUpperCase()) ||
          (url && l.receiptUrl === url))
  );

  let verification;
  try {
    if ((UPSTREAM_PROVIDER === "birrverify" || UPSTREAM_PROVIDER === "auto") && BIRRVERIFY_API_KEY) {
      const r = await fetch("https://api.birrverify.com/api/v1/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-API-Key": BIRRVERIFY_API_KEY },
        body: JSON.stringify({
          bank: normBank,
          ...(ref ? { reference: ref } : {}),
          ...(url ? { receipt_url: url } : {}),
          ...(acct ? { account_number: acct, phone: acct } : {})
        })
      });
      verification = { mode: "birrverify", duplicate: Boolean(duplicate), data: await r.json() };
    } else if ((UPSTREAM_PROVIDER === "verify_et" || UPSTREAM_PROVIDER === "auto") && VERIFY_ET_API_KEY) {
      const r = await fetch("https://verify.et/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": VERIFY_ET_API_KEY },
        body: JSON.stringify({
          bank: normBank,
          ...(ref ? { reference: ref } : {}),
          ...(url ? { receiptUrl: url } : {}),
          ...(acct ? { accountNumber: acct } : {})
        })
      });
      verification = { mode: "verify_et", duplicate: Boolean(duplicate), data: await r.json() };
    } else {
      const cleanVal = (ref || url).replace(/\s+/g, "");
      verification = {
        mode: "gateway_preview",
        verified: cleanVal.length >= 6,
        duplicate: Boolean(duplicate),
        firstCheckedAt: duplicate ? duplicate.createdAt : null,
        bank: normBank,
        reference: ref || null,
        receipt_url: url || null
      };
    }
  } catch (err) {
    return { httpStatus: 502, body: { ok: false, error: err.message } };
  }

  user.usedThisMonth += 1;
  state.logs.unshift({
    id: crypto.randomUUID(),
    userEmail: user.email,
    keyId: apiKeyRec ? apiKeyRec.id : null,
    provider: normBank,
    reference: ref || url,
    receiptUrl: url || null,
    accountOrPhone: acct || null,
    duplicate: Boolean(duplicate),
    createdAt: new Date().toISOString()
  });

  return {
    httpStatus: 200,
    body: {
      ok: true,
      verification,
      usage: {
        limit: user.monthlyQuota,
        used: user.usedThisMonth,
        remaining: Math.max(0, user.monthlyQuota - user.usedThisMonth)
      }
    }
  };
}

app.post("/api/auth/register", (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const fullName = String(req.body.fullName || "").trim();
  const phone = String(req.body.phone || "").trim();

  if (!email || password.length < 6) {
    return res.status(400).json({ ok: false, error: "Email and password (min 6 chars) required." });
  }
  if (state.users.has(email)) {
    return res.status(409).json({ ok: false, error: "Email already registered." });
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
  res.json({ ok: true, token: sessionToken, user: sanitizeUser(user), demoOtp: code });
});

app.post("/api/auth/login", (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const user = state.users.get(email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ ok: false, error: "Invalid email or password." });
  }
  const sessionToken = issueSessionToken(email);
  res.json({ ok: true, token: sessionToken, user: sanitizeUser(user) });
});

app.get("/api/auth/me", requireUser, (req, res) => {
  res.json({ ok: true, user: sanitizeUser(req.user) });
});

app.post("/api/auth/verify-account", requireUser, (req, res) => {
  const code = String(req.body.code || "").trim();
  if (!code || code !== req.user.verificationCode) {
    return res.status(400).json({ ok: false, error: "Invalid verification code." });
  }
  req.user.isVerified = true;
  res.json({ ok: true, user: sanitizeUser(req.user) });
});

app.post("/api/keys", requireUser, (req, res) => {
  if (!req.user.isVerified) {
    return res.status(403).json({ ok: false, error: "Verify your account before generating an API key." });
  }
  const label = String(req.body.label || "API Key").trim().slice(0, 60);
  const rawKey = `fyd_live_${crypto.randomBytes(24).toString("base64url")}`;
  const keyHash = hashSecret(rawKey);
  const record = {
    id: crypto.randomUUID(),
    email: req.user.email,
    label,
    prefix: rawKey.slice(0, 16) + "...",
    keyHash,
    status: "active",
    createdAt: new Date().toISOString(),
    lastUsedAt: null
  };
  state.apiKeys.set(keyHash, record);
  res.json({ ok: true, apiKey: rawKey, user: sanitizeUser(req.user) });
});

app.post("/api/keys/:id/revoke", requireUser, (req, res) => {
  for (const rec of state.apiKeys.values()) {
    if (rec.id === req.params.id && rec.email === req.user.email) {
      rec.status = "revoked";
      return res.json({ ok: true, user: sanitizeUser(req.user) });
    }
  }
  res.status(404).json({ ok: false, error: "Key not found." });
});

app.get("/api/v1/providers", (_req, res) => {
  res.json({ ok: true, count: PROVIDERS.length, providers: PROVIDERS });
});

app.post("/api/v1/verify", requireApiKey, async (req, res) => {
  const result = await runVerification({
    user: req.user,
    apiKeyRec: req.apiKeyRec,
    bank: req.body.bank,
    reference: req.body.reference || req.body.transactionNumber,
    receiptUrl: req.body.receipt_url || req.body.receiptUrl,
    accountOrPhone: req.body.account_number || req.body.accountNumber || req.body.phone
  });
  res.status(result.httpStatus).json(result.body);
});

app.get("/api/logs", requireUser, (req, res) => {
  res.json({ ok: true, logs: state.logs.filter(l => l.userEmail === req.user.email).slice(0, 30) });
});

app.post("/telegram/webhook", async (req, res) => {
  if (WEBHOOK_SECRET && req.headers["x-telegram-bot-api-secret-token"] !== WEBHOOK_SECRET) {
    return res.status(401).json({ ok: false });
  }
  const msg = req.body && req.body.message;
  if (!msg || !msg.chat || !msg.chat.id || !BOT_TOKEN) return res.json({ ok: true });

  const chatId = msg.chat.id;
  const text = String(msg.text || "").trim();
  let reply = "Send: /verify <api_key> <bank> <reference_or_url>";

  if (text.startsWith("/verify ")) {
    const parts = text.split(/\s+/);
    const [, apiKey, bank, refOrUrl] = parts;
    const keyRec = apiKey ? state.apiKeys.get(hashSecret(apiKey)) : null;
    const user = keyRec ? state.users.get(keyRec.email) : null;
    if (!keyRec || keyRec.status !== "active" || !user || !user.isVerified) {
      reply = "Invalid or unverified API key.";
    } else {
      const isUrl = /^https?:\/\//i.test(refOrUrl || "");
      const out = await runVerification({
        user,
        apiKeyRec: keyRec,
        bank,
        reference: isUrl ? "" : refOrUrl,
        receiptUrl: isUrl ? refOrUrl : ""
      });
      reply = JSON.stringify(out.body, null, 2);
    }
  }

  await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text: reply.slice(0, 4000) })
  }).catch(() => {});

  res.json({ ok: true });
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => console.log(`Listening on http://localhost:${PORT}`));
