"use strict";
const { parseTelebirr } = require("./telebirr");

/*
 * Statuses. Only "verified" means money can be trusted.
 *   verified       the bank confirmed it
 *   already_used   genuine, but this account checked it before
 *   wrong_receiver genuine, but paid to someone else
 *   wrong_amount   genuine, but less than expected
 *   not_found      the bank has no such receipt (or the details don't match)
 *   manual_check   the bank can't be reached from this server: open the link
 *   unavailable    service problem: try again. Says nothing about the receipt
 */

const httpUrl = u => (typeof u === "string" && /^https?:\/\//i.test(u) ? u : null);
const digits = s => String(s || "").replace(/\D/g, "");

function normalizeReference(bankId, raw) {
  let ref = String(raw || "").trim();
  // People often paste the whole SMS sentence around a link.
  const link = ref.match(/https?:\/\/\S+/i);
  if (link) ref = link[0].replace(/[.,;)\]]+$/, "");
  if (bankId === "telebirr") {
    const m = ref.match(/transactioninfo\.ethiotelecom\.et\/receipt\/([A-Za-z0-9]+)/i);
    ref = (m ? m[1] : ref.replace(/\s+/g, "")).toUpperCase();
  }
  return ref;
}

/** true / false / null (cannot tell) for a possibly masked number like 1****6171. */
function accountMatches(shown, saved) {
  if (!shown) return null;
  const local = d => (d.length >= 10 && /^(251|0)9|^(251|0)7/.test(d) ? d.replace(/^(251|0)/, "") : d);
  const parts = String(shown).split(/[^\d]+/);
  const mine = local(digits(saved));
  if (!mine) return null;
  if (parts.length === 1) {
    const s = local(parts[0]);
    return s.length >= 8 ? s.endsWith(mine) || mine.endsWith(s) : null;
  }
  const head = parts[0].replace(/^251(?=[79]|$)/, "").replace(/^0(?=[79])/, "");
  const tail = parts[parts.length - 1];
  if (tail.length < 3) return null;
  return mine.startsWith(head) && mine.endsWith(tail);
}

async function fetchTelebirr(ref, fetchImpl) {
  if (!/^[A-Z0-9]{8,14}$/.test(ref)) return null;
  const url = `https://transactioninfo.ethiotelecom.et/receipt/${ref}`;
  try {
    const r = await fetchImpl(url, { signal: AbortSignal.timeout(12000), redirect: "error" });
    if (!r.ok) return null;
    const parsed = parseTelebirr(await r.text(), ref);
    return parsed ? { ...parsed, sourceUrl: url } : null;
  } catch {
    return null; // usually: server is outside Ethiopia
  }
}

async function askService({ bank, reference, account, phone }, { chekiUrl, fetchImpl }) {
  const body = { bank, reference };
  if (account) body.accountNumber = digits(account);
  if (phone) body.phoneNumber = "251" + digits(phone).replace(/^(251|0)/, "");
  const r = await fetchImpl(`${chekiUrl}/api/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(65000) // some banks take 30s+
  });
  return { http: r.status, data: await r.json().catch(() => null) };
}

function receiptFrom(d) {
  const keys = ["reference", "amount", "currency", "date", "senderName", "senderAccount",
    "receiverName", "receiverAccount", "transactionStatus"];
  const out = Object.fromEntries(keys.filter(k => d[k] != null).map(k => [k, d[k]]));
  if (d.bankAccountNumber) out.receiverAccount = d.bankAccountNumber;
  if (d.bankAccountName) out.receiverName = d.bankAccountName;
  return out;
}

/** Ask the bank. Returns { status, message, receipt, openUrl }. Never throws. */
async function lookupReceipt(input, options) {
  const { bank, reference } = input;
  const fetchImpl = options.fetchImpl || fetch;
  const result = (status, message, extra) => ({ status, message, receipt: null, openUrl: null, ...extra });

  if (bank === "telebirr" && options.telebirrDirect) {
    const page = await fetchTelebirr(reference, fetchImpl);
    if (page && !page.found) return result("not_found", "Telebirr has no receipt with this number.");
    if (page) {
      const extra = { receipt: receiptFrom(page), openUrl: page.sourceUrl };
      return page.verified
        ? result("verified", "Confirmed on Telebirr's receipt page.", extra)
        : result("not_found", "Telebirr's receipt is not a completed payment for this number.", extra);
    }
  }

  let http, data;
  try {
    ({ http, data } = await askService(input, { chekiUrl: options.chekiUrl, fetchImpl }));
  } catch (err) {
    return result("unavailable", err.name === "TimeoutError"
      ? "The bank took too long to answer. Try again."
      : "Could not reach the verification service. Check the server's connection.");
  }
  if (!data) return result("unavailable", `The verification service sent an unreadable reply (${http}).`);

  const openUrl = httpUrl(data.sourceUrl) || httpUrl(data.fallbackUrl);
  if (http === 200 && data.success === true && data.verified === true && !data.decodedOnly && !data.parsed) {
    return result("verified", "Confirmed by the bank.", { receipt: receiptFrom(data), openUrl });
  }
  if (http === 200 && (data.decodedOnly || data.parsed)) {
    return result("manual_check", "The details were read but the bank did not confirm them. Do not accept without checking.", { openUrl });
  }
  if (data.fallbackUrl) {
    return result("manual_check",
      "This bank can't be checked from this server. Open the official receipt and compare amount, receiver and date.",
      { openUrl });
  }
  const why = typeof data.error === "string" ? data.error : "";
  if (http === 422 || http === 404) return result("not_found", why || "The bank has no matching receipt.", { openUrl });
  if (http === 400) return result("invalid_input", why || "Check the details and try again.");
  return result("unavailable", why || `The bank or verification service is having trouble (${http}). Try again.`);
}

/** Business rules applied to a bank-confirmed receipt. */
function applyChecks(result, { accounts = [], expectedAmount, duplicate }) {
  const warnings = [];
  if (result.status !== "verified") return { ...result, warnings };
  const receipt = result.receipt || {};
  const change = (status, message) => ({ ...result, status, message, warnings });

  if (duplicate) {
    return change("already_used", `This receipt was already checked on ${duplicate.createdAt.slice(0, 10)}. Don't accept it twice.`);
  }
  if (accounts.length) {
    const matches = accounts.map(a => accountMatches(receipt.receiverAccount, a.number));
    if (!matches.includes(true)) {
      if (matches.every(m => m === false)) {
        return change("wrong_receiver", "Genuine receipt, but the money did not go to one of your saved accounts.");
      }
      warnings.push("The receiver's account could not be compared. Check the receiver name.");
    }
  } else {
    warnings.push("Add your receiving accounts so wrong receivers are caught automatically.");
  }
  if (expectedAmount > 0) {
    if (!(Number(receipt.amount) > 0)) warnings.push("The receipt shows no amount. Check it yourself.");
    else if (Number(receipt.amount) + 0.001 < expectedAmount) {
      return change("wrong_amount", `Paid ${receipt.amount} ETB, but you expected ${expectedAmount} ETB.`);
    }
  }
  return { ...result, warnings };
}

module.exports = { lookupReceipt, applyChecks, normalizeReference, accountMatches };
