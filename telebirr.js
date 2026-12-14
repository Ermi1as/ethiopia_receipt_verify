"use strict";
// Reads Ethio telecom's receipt page. Fails closed: anything unexpected is not "verified".
const clean = s => s.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
  .replace(/\s+/g, " ").trim();

function tableRows(html) {
  const rows = [];
  for (const tr of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...tr[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(m => clean(m[1]));
    if (cells.length) rows.push(cells);
  }
  return rows;
}

/** Value beside a label, or below it when the label row is a column header. */
function lookup(rows, label) {
  const re = new RegExp(label, "i");
  for (let r = 0; r < rows.length; r++) {
    const c = rows[r].findIndex(cell => re.test(cell));
    if (c === -1) continue;
    const isHeader = rows[r].length >= 3 && rows[r].every(cell => /[a-z]/i.test(cell));
    const value = isHeader ? rows[r + 1]?.[c] : rows[r][c + 1];
    if (value) return value;
  }
  return null;
}

/** @returns {null | {found:false} | {found:true, verified:boolean, ...}} null = unreadable page */
function parseTelebirr(html, reference) {
  if (/This request is not correct/i.test(html)) return { found: false };
  if (!/telebirr/i.test(html)) return null;
  const rows = tableRows(html);
  const invoice = lookup(rows, "Invoice\\s*No");
  const status = lookup(rows, "transaction status");
  const amountText = lookup(rows, "Settled\\s*Amount");
  const amount = Number((amountText || "").replace(/,/g, "").match(/\d+(\.\d+)?/)?.[0]);
  if (!invoice || !status || !(amount > 0)) return null;

  const bankLine = lookup(rows, "Bank account number");
  const bankMatch = bankLine && bankLine.match(/^(\d{8,})\s*(.*)$/);
  return {
    found: true,
    verified: invoice.toUpperCase() === reference.toUpperCase() && /^completed$/i.test(status),
    reference: invoice,
    transactionStatus: status,
    amount,
    currency: "ETB",
    date: lookup(rows, "Payment date"),
    senderName: lookup(rows, "Payer Name"),
    receiverName: (bankMatch && bankMatch[2]) || lookup(rows, "Credited Party name"),
    // For wallet-to-bank transfers the bank account is the real destination.
    receiverAccount: bankMatch ? bankMatch[1] : lookup(rows, "Credited party account no")
  };
}

module.exports = { parseTelebirr };
