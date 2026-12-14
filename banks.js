"use strict";
// Only banks the verification service can actually check. ids must match its API.
// extra: a second value the bank needs. "account" or "phone".
const bank = (id, name, group, hint, extra) => ({ id, name, group, hint, extra: extra || null });

const BANKS = [
  bank("telebirr", "Telebirr", "wallet", "Transaction number, e.g. DET0SAMPLE"),
  bank("cbebirr", "CBE Birr", "wallet", "Receipt number (TID) from the SMS",
    { field: "phone", label: "Payer's phone number", required: true }),
  bank("mpesa", "M-Pesa Ethiopia", "wallet", "Transaction number"),
  bank("ebirr", "eBirr", "wallet", "Receipt link from the SMS"),
  bank("kaafi", "KAAFI Microfinance", "wallet", "eBirr receipt link"),
  bank("cbe", "Commercial Bank of Ethiopia", "bank", "Receipt link (best), or FT number",
    { field: "account", label: "Receiving account (old FT receipts only)", required: false }),
  bank("boa", "Bank of Abyssinia", "bank", "Reference, e.g. FT25SAMPLE06",
    { field: "account", label: "Account on the receipt, usually the sender's (last 5 digits)", required: true }),
  bank("dashen", "Dashen Bank", "bank", "16-character FT Ref"),
  bank("awash", "Awash Bank", "bank", "Receipt share link from the SMS"),
  bank("zemen", "Zemen Bank", "bank", "Share link, or Reference No",
    { field: "account", label: "Payer account, last 8 digits (not needed with a link)", required: false }),
  bank("siinqee", "Siinqee Bank", "bank", "Receipt link or Ref (letter case matters)"),
  bank("wegagen", "Wegagen Bank", "bank", "Share link from the receipt"),
  bank("abay", "Abay Bank", "bank", "Share link from the receipt"),
  bank("amhara", "Amhara Bank", "bank", "FT reference"),
  bank("bunna", "Bunna Bank", "bank", "Receipt link or QR link"),
  bank("zamzam", "ZamZam Bank", "bank", "Number at the end of the receipt link"),
  bank("hijra", "Hijra Bank", "bank", "Receipt link"),
  bank("rammis", "Rammis Bank", "bank", "Receipt link")
];

const ALIASES = { "cbe-birr": "cbebirr", "m-pesa": "mpesa", "dashen-bank": "dashen",
  "awash-bank": "awash", "zemen-bank": "zemen", "wegagen-bank": "wegagen", "coopay-ebirr": "ebirr" };

function getBank(id) {
  const key = String(id || "").trim().toLowerCase();
  return BANKS.find(b => b.id === (ALIASES[key] || key)) || null;
}

module.exports = { BANKS, getBank };
