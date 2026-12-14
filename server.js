"use strict";
require("dotenv").config();
const express = require("express");
const crypto = require("crypto");
const path = require("path");
const { BANKS, getBank } = require("./lib/banks");
const { lookupReceipt, applyChecks, normalizeReference } = require("./lib/verify");
const { createStore } = require("./lib/store");

const PLANS = { free: 100, starter: 1000, quarter: 5000 };
const sha256 = v => crypto.createHash("sha256").update(String(v)).digest("hex");
const safeEqual = (a, b) => crypto.timingSafeEqual(Buffer.from(sha256(a)), Buffer.from(sha256(b)));
const month = () => new Date().toISOString().slice(0, 7);
const text = (v, max = 200) => (typeof v === "string" || typeof v === "number" ? String(v).trim().slice(0, max) : "");

function phoneNumber(raw) {
  const d = text(raw, 20).replace(/\D/g, "").replace(/^(251|0)/, "");
  return /^[79]\d{8}$/.test(d) ? "+251" + d : null;
}
function hashPin(pin, salt = crypto.randomBytes(16).toString("hex")) {
  return `${salt}:${crypto.scryptSync(pin, salt, 32).toString("hex")}`;
}
const checkPin = (pin, stored) => safeEqual(hashPin(pin, stored.split(":")[0]), stored);

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

/** Fixed-window limiter, in memory. */
function limiter(max, windowMs) {
  const hits = new Map();
  return key => {
    const now = Date.now();
    if (hits.size > 10000) hits.clear();
    let h = hits.get(key);
    if (!h || h.reset < now) hits.set(key, (h = { n: 0, reset: now + windowMs }));
    if (++h.n > max) throw new HttpError(429, "Too many attempts. Wait a few minutes.");
  };
}

function createApp(config = {}) {
  const cfg = {
    dataDir: process.env.DATA_DIR || path.join(__dirname, "data"),
    sessionSecret: process.env.SESSION_SECRET || "",
    chekiUrl: (process.env.CHEKI_URL || "https://cheki.et").replace(/\/+$/, ""),
    telebirrDirect: process.env.TELEBIRR_DIRECT !== "off",
    adminToken: process.env.ADMIN_TOKEN || "",
    botToken: process.env.BOT_TOKEN || "",
    webhookSecret: process.env.WEBHOOK_SECRET || "",
    fetchImpl: undefined,
    ...config
  };
  if (!cfg.sessionSecret) {
    if (process.env.NODE_ENV === "production") throw new Error("Set SESSION_SECRET.");
    cfg.sessionSecret = crypto.randomBytes(32).toString("hex");
  }
  const { db, save } = createStore(cfg.dataDir);
  const authLimit = limiter(8, 15 * 60000);
  const ipLimit = limiter(60, 15 * 60000);
  const verifyLimit = limiter(30, 60000);

  const sign = s => crypto.createHmac("sha256", cfg.sessionSecret).update(s).digest("base64url");
  function issueToken(u) {
    const body = Buffer.from(JSON.stringify({ p: u.phone, v: u.tokenVersion, e: Date.now() + 7 * 864e5 })).toString("base64url");
    return `${body}.${sign(body)}`;
  }
  function sessionUser(req) {
    const [body, sig] = String(req.headers.authorization || "").replace(/^Bearer /, "").split(".");
    if (!body || !sig || !safeEqual(sig, sign(body))) return null;
    const p = JSON.parse(Buffer.from(body, "base64url"));
    const u = db.users[p.p];
    return u && u.tokenVersion === p.v && p.e > Date.now() ? u : null;
  }
  const keyUser = raw => {
    const hash = sha256(raw);
    for (const u of Object.values(db.users)) {
      const key = u.apiKeys.find(k => k.hash === hash && k.status === "active");
      if (key) return { u, key };
    }
    return null;
  };

  function usage(u) {
    if (u.month !== month()) { u.month = month(); u.used = 0; }
    const limit = PLANS[u.plan] || PLANS.free;
    const now = new Date();
    return { limit, used: u.used, remaining: Math.max(0, limit - u.used),
      resetsOn: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)).toISOString().slice(0, 10) };
  }
  const publicUser = u => ({
    businessName: u.businessName, phone: u.phone, email: u.email, plan: u.plan,
    pendingPlan: u.pendingPlan, accounts: u.accounts, usage: usage(u),
    apiKeys: u.apiKeys.map(({ hash, ...k }) => k)
  });

  async function runVerification(u, body) {
    const bank = getBank(body.bank);
    if (!bank) throw new HttpError(422, "Unsupported bank.");
    const reference = normalizeReference(bank.id, text(body.reference || body.transactionNumber || body.receipt_url, 500));
    if (!reference) throw new HttpError(422, "Enter the receipt number or link.");
    let account = text(body.accountNumber || body.account_number, 30);
    const phone = text(body.phoneNumber || body.phone, 20);
    const isLink = /^https?:/i.test(reference);
    if (bank.extra?.required && !(bank.extra.field === "phone" ? phone : account) && !isLink) {
      throw new HttpError(422, `${bank.name} also needs: ${bank.extra.label}.`);
    }
    // Old CBE receipts are looked up by the receiving account, which we may already know.
    if (bank.id === "cbe" && !account) account = u.accounts.find(a => a.bankId === "cbe")?.number || "";
    const expectedAmount = Number(body.expectedAmount) || 0;

    verifyLimit(u.phone);
    if (usage(u).remaining <= 0) throw new HttpError(429, "Monthly quota reached.");
    u.used += 1; // reserve before awaiting so parallel calls can't overshoot
    const found = await lookupReceipt({ bank: bank.id, reference, account, phone }, cfg);
    if (["unavailable", "manual_check", "invalid_input"].includes(found.status)) u.used = Math.max(0, u.used - 1);

    const ids = [reference, found.receipt?.reference].filter(Boolean).map(s => String(s).toUpperCase());
    const duplicate = db.logs.find(l => l.user === u.phone && l.bankId === bank.id && l.confirmed &&
      l.ids.some(id => ids.includes(id)));
    const out = applyChecks(found, { accounts: u.accounts, expectedAmount, duplicate });
    const record = {
      id: crypto.randomUUID(), user: u.phone, bankId: bank.id, bankName: bank.name, reference, ids,
      status: out.status, amount: out.receipt?.amount ?? null, openUrl: out.openUrl,
      // Only an accepted payment "uses up" a receipt.
      confirmed: out.status === "verified", createdAt: new Date().toISOString()
    };
    db.logs.unshift(record);
    let mine = 0;
    db.logs = db.logs.filter(l => l.user !== u.phone || l.confirmed || ++mine <= 500);
    save();
    return { ok: true, verified: out.status === "verified", bank: bank.id, reference, ...out, usage: usage(u) };
  }

  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use((req, res, next) => {
    res.set({ "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer",
      "Content-Security-Policy": "default-src 'self'; frame-ancestors 'none'; base-uri 'none'" });
    if (req.path.startsWith("/api")) res.set("Cache-Control", "no-store");
    next();
  });
  app.use(express.json({ limit: "32kb" }));
  app.use(express.static(path.join(__dirname, "public")));

  const handle = fn => async (req, res, next) => {
    try { req.body = req.body || {}; res.json(await fn(req)); } catch (e) { next(e); }
  };
  const authed = fn => handle(req => {
    let u = null;
    try { u = sessionUser(req); } catch {}
    if (!u) throw new HttpError(401, "Please sign in again.");
    return fn(u, req);
  });
  const signedIn = u => ({ ok: true, token: issueToken(u), user: publicUser(u) });

  app.get("/api/v1/providers", handle(() => ({ ok: true, providers: BANKS })));

  app.post("/api/auth/register", handle(req => {
    ipLimit(req.ip);
    const phone = phoneNumber(req.body.phone);
    const pin = text(req.body.pin, 10);
    const businessName = text(req.body.businessName, 80);
    if (!phone || !/^\d{4,6}$/.test(pin) || !businessName) {
      throw new HttpError(400, "Enter a business name, a valid Ethiopian phone and a 4 to 6 digit PIN.");
    }
    if (db.users[phone]) throw new HttpError(409, "This phone already has an account. Sign in.");
    const u = db.users[phone] = { phone, businessName, email: text(req.body.email, 120), pin: hashPin(pin),
      tokenVersion: 1, plan: "free", pendingPlan: null, month: month(), used: 0, accounts: [], apiKeys: [] };
    save();
    return signedIn(u);
  }));

  app.post("/api/auth/login", handle(req => {
    ipLimit(req.ip);
    const phone = phoneNumber(req.body.phone) || "";
    authLimit(phone);
    const u = db.users[phone];
    if (!u || !checkPin(text(req.body.pin, 10), u.pin)) throw new HttpError(401, "Wrong phone number or PIN.");
    return signedIn(u);
  }));

  app.get("/api/me", authed(u => ({ ok: true, user: publicUser(u) })));
  app.post("/api/verify", authed((u, req) => runVerification(u, req.body)));
  app.get("/api/logs", authed(u => ({ ok: true,
    logs: db.logs.filter(l => l.user === u.phone).slice(0, 100).map(({ user, ids, ...l }) => l) })));

  const changed = u => { save(); return { ok: true, user: publicUser(u) }; };
  app.post("/api/profile", authed((u, req) => {
    u.businessName = text(req.body.businessName, 80) || u.businessName;
    u.email = text(req.body.email, 120);
    return changed(u);
  }));
  app.post("/api/pin", authed((u, req) => {
    authLimit(u.phone);
    if (!checkPin(text(req.body.current, 10), u.pin)) throw new HttpError(400, "Current PIN is wrong.");
    if (!/^\d{4,6}$/.test(text(req.body.next, 10))) throw new HttpError(400, "New PIN must be 4 to 6 digits.");
    u.pin = hashPin(text(req.body.next, 10));
    u.tokenVersion += 1; // signs out other devices
    save();
    return signedIn(u);
  }));
  app.post("/api/accounts", authed((u, req) => {
    const bank = getBank(req.body.bankId);
    const number = text(req.body.number, 30).replace(/[\s-]/g, "");
    if (!bank || !/^\+?\d{8,16}$/.test(number)) throw new HttpError(400, "Choose a bank and enter the full account or phone number.");
    if (u.accounts.length >= 30) throw new HttpError(400, "Account limit reached.");
    u.accounts.push({ id: crypto.randomUUID(), bankId: bank.id, number });
    return changed(u);
  }));
  app.delete("/api/accounts/:id", authed((u, req) => {
    u.accounts = u.accounts.filter(a => a.id !== req.params.id);
    return changed(u);
  }));
  app.post("/api/keys", authed((u, req) => {
    if (u.apiKeys.filter(k => k.status === "active").length >= 10) throw new HttpError(400, "Revoke a key first.");
    const raw = "rv_live_" + crypto.randomBytes(24).toString("base64url");
    u.apiKeys.unshift({ id: crypto.randomUUID(), name: text(req.body.name, 60) || "API key",
      prefix: raw.slice(0, 14) + "…", hash: sha256(raw), status: "active", createdAt: new Date().toISOString() });
    return { ...changed(u), apiKey: raw };
  }));
  app.delete("/api/keys/:id", authed((u, req) => {
    const k = u.apiKeys.find(k => k.id === req.params.id);
    if (k) k.status = "revoked";
    return changed(u);
  }));
  app.post("/api/plan", authed((u, req) => {
    const plan = text(req.body.plan, 20);
    if (!Object.hasOwn(PLANS, plan)) throw new HttpError(400, "Unknown plan.");
    // Downgrades are instant. Paid plans wait for the owner to confirm payment.
    if (plan === "free") { u.plan = plan; u.pendingPlan = null; } else u.pendingPlan = plan;
    return changed(u);
  }));
  app.post("/api/admin/approve", handle(req => {
    ipLimit(req.ip);
    if (!cfg.adminToken || !safeEqual(req.headers["x-admin-token"] || "", cfg.adminToken)) throw new HttpError(401, "Unauthorized.");
    const u = db.users[phoneNumber(req.body.phone)];
    if (!u?.pendingPlan) throw new HttpError(404, "No pending plan for that phone.");
    u.plan = u.pendingPlan; u.pendingPlan = null;
    return changed(u);
  }));

  app.post("/api/v1/verify", handle(req => {
    const raw = String(req.headers["x-api-key"] || String(req.headers.authorization || "").replace(/^Bearer /, ""));
    const match = raw && keyUser(raw);
    if (!match) throw new HttpError(401, "Invalid or revoked API key.");
    return runVerification(match.u, req.body);
  }));

  app.post("/telegram/webhook", handle(async req => {
    if (!cfg.botToken || !cfg.webhookSecret ||
        !safeEqual(req.headers["x-telegram-bot-api-secret-token"] || "", cfg.webhookSecret)) {
      throw new HttpError(401, "Unauthorized.");
    }
    const msg = req.body.message;
    if (!msg?.chat?.id) return { ok: true };
    const [cmd, key, bank, reference, extra] = String(msg.text || "").trim().split(/\s+/);
    let reply = "Send: /verify <api_key> <bank> <number_or_link> [account_or_phone]";
    if (cmd === "/verify" && reference) {
      const match = keyUser(key);
      try {
        if (!match) reply = "Invalid API key.";
        else {
          const phoneField = getBank(bank)?.extra?.field === "phone";
          const r = await runVerification(match.u, { bank, reference, [phoneField ? "phoneNumber" : "accountNumber"]: extra });
          reply = [r.status.toUpperCase().replace("_", " "), r.message,
            r.receipt?.amount && `Amount: ${r.receipt.amount} ETB`,
            r.receipt?.receiverName && `Receiver: ${r.receipt.receiverName}`, ...r.warnings, r.openUrl]
            .filter(Boolean).join("\n");
        }
      } catch (e) { reply = e.status ? e.message : "Something went wrong."; }
    }
    // Reply without blocking: Telegram retries slow webhooks.
    (cfg.fetchImpl || fetch)(`https://api.telegram.org/bot${cfg.botToken}/sendMessage`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: msg.chat.id, text: reply.slice(0, 4000) })
    }).catch(() => {});
    return { ok: true };
  }));

  app.use("/api", (_req, res) => res.status(404).json({ ok: false, error: "Not found." }));
  app.use((err, _req, res, _next) => {
    const status = err.status || 500;
    if (status === 500) console.error(err);
    res.status(status).json({ ok: false, error: status === 500 ? "Server error." : err.message });
  });
  return app;
}

if (require.main === module) {
  const port = process.env.PORT || 3000;
  createApp().listen(port, () => console.log(`Receipt Verifier on http://localhost:${port}`));
}
module.exports = { createApp };
