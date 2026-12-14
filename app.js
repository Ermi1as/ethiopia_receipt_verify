"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const API = String(window.API_URL || "").replace(/\/+$/, "");
  const CHEKI = "https://cheki.et";
  // Only these hosts are ever shown as an official receipt. A pasted link could be fake.
  const BANK_HOSTS = ["mbreciept.cbe.com.et", "mb.cbe.com.et", "apps.cbe.com.et", "cbepay1.cbe.com.et",
    "transactioninfo.ethiotelecom.et", "cs.bankofabyssinia.com", "receipts.dashenbanksc.com", "awashpay.awashbank.com",
    "share.zemenbank.com", "receipts.siinqeebank.com", "receipt.ebirr.com", "transinfo.wegagenbanksc.com.et",
    "abaymobile.com.et", "transaction.amharabank.com.et", "receipt.amharabank.com.et", "online.bunnabanksc.com",
    "receipt-backend.zamzambank.com.et", "receipt.hijradigital.com", "invoice.rammisbank.et"];
  let lang = localStorage.getItem("rv_lang") || "en";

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
  
  
  const LABELS = {
    en: { verified: "Verified", already_used: "Already used", wrong_receiver: "Wrong receiver", wrong_amount: "Wrong amount",
      not_found: "Not found", manual_check: "Check manually", unavailable: "Try again", invalid_input: "Check details",
      amount: "Amount", senderName: "Sender", receiverName: "Receiver", receiverAccount: "Receiver account",
      date: "Date", reference: "Reference", open: "Open official receipt", checking: "Checking…" },
    am: { verified: "ተረጋግጧል", already_used: "ከዚህ በፊት ጥቅም ላይ ውሏል", wrong_receiver: "የተሳሳተ ተቀባይ", wrong_amount: "የተሳሳተ መጠን",
      not_found: "አልተገኘም", manual_check: "በእጅ ያረጋግጡ", unavailable: "እንደገና ይሞክሩ", invalid_input: "መረጃውን ያረጋግጡ",
      amount: "መጠን", senderName: "ላኪ", receiverName: "ተቀባይ", receiverAccount: "የተቀባይ ሂሳብ",
      date: "ቀን", reference: "ማጣቀሻ", open: "ደረሰኙን ክፈት", checking: "በማረጋገጥ ላይ…",
      verify: "አረጋግጥ", history: "ታሪክ", accounts: "ሂሳቦቼ", settings: "ማስተካከያ", signin: "ግባ", create: "መለያ ፍጠር",
      welcome: "ዕቃ ከማስረከብዎ በፊት ክፍያውን ያረጋግጡ", bank: "ባንክ ወይም ዋሌት", ref: "የደረሰኝ ቁጥር ወይም ሊንክ",
      expected: "የሚጠበቀው መጠን በብር (አማራጭ)", run: "ደረሰኙን አረጋግጥ" }
  };
  const english = new Map([...document.querySelectorAll("[data-t]")].map(e => [e, e.textContent]));
  const t = k => LABELS[lang][k] || LABELS.en[k] || k;

  function translate() {
    english.forEach((en, e) => { e.textContent = LABELS[lang][e.dataset.t] || en; });
    document.documentElement.lang = lang;
    $("lang").textContent = lang === "en" ? "አማርኛ" : "English";
  }

  function el(tag, props, ...kids) {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...kids.filter(Boolean));
    return e;
  }
  const link = url => /^https:\/\//i.test(url || "") &&
    el("a", { href: url, target: "_blank", rel: "noopener noreferrer", textContent: t("open") });

  let toastTimer;
  function toast(message) {
    $("toast").textContent = message; $("toast").hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => ($("toast").hidden = true), 5000);
  }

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

  const read = key => { try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; } };
  const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));
  let accounts = read("rv_accounts"), logs = read("rv_logs");

  function officialUrl(bankId, reference, account) {
    if (/^https?:/i.test(reference)) {
      try {
        const u = new URL(reference);
        return u.protocol === "https:" && BANK_HOSTS.includes(u.hostname) ? u.href : null;
      } catch { return null; }
    }
    if (bankId === "telebirr") return "https://transactioninfo.ethiotelecom.et/receipt/" + encodeURIComponent(reference);
    if (["cbe", "dashen", "zemen", "zamzam"].includes(bankId)) {
      const q = new URLSearchParams({ bank: bankId, reference });
      if (account) q.set("account", account.replace(/\D/g, ""));
      return `${CHEKI}/api/receipt?${q}`;
    }
    return null;
  }

  async function lookup({ bank, reference, account, phone }) {
    const openUrl = officialUrl(bank, reference, account);
    const manual = why => ({ status: "manual_check", receipt: null, openUrl,
      message: why + (openUrl ? " Open the official receipt and check the amount, receiver and date."
        : " Check this payment in your bank app.") });
    if (!API) return manual("Automatic verification is not set up yet.");
    const body = { bank, reference };
    if (account) body.accountNumber = account.replace(/\D/g, "");
    if (phone) body.phoneNumber = "251" + phone.replace(/\D/g, "").replace(/^(251|0)/, "");
    let http, data;
    try {
      const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body), signal: AbortSignal.timeout(65000) });
      http = r.status;
      data = await r.json();
    } catch {
      return { ...manual("Could not reach the verification service."), status: "unavailable" };
    }
    if (http === 200 && data.success === true && data.verified === true && !data.decodedOnly && !data.parsed) {
      const receipt = { ...data };
      if (data.bankAccountNumber) receipt.receiverAccount = data.bankAccountNumber;
      if (data.bankAccountName) receipt.receiverName = data.bankAccountName;
      return { status: "verified", message: "Confirmed by the bank.", receipt, openUrl: httpUrl(data.sourceUrl) || openUrl };
    }
    if (data.fallbackUrl || data.decodedOnly || data.parsed) return manual("This receipt could not be checked automatically.");
    if (http === 422 || http === 404) return { status: "not_found", message: data.error || "No matching receipt.", receipt: null, openUrl };
    return { ...manual(data.error || `The service is having trouble (${http}).`), status: "unavailable" };
  }

  function renderSlip(res) {
    const slip = $("slip");
    slip.className = res.status === "verified" ? "ok"
      : ["manual_check", "already_used", "unavailable", "invalid_input"].includes(res.status) ? "warn" : "";
    const r = res.receipt || {};
    const rows = ["amount", "senderName", "receiverName", "receiverAccount", "date", "reference"]
      .filter(k => r[k] != null && r[k] !== "")
      .map(k => el("div", {}, el("dt", { textContent: t(k) }),
        el("dd", { textContent: k === "amount" ? `${r[k]} ${r.currency || "ETB"}` : String(r[k]) })));
    slip.replaceChildren(el("div", { className: "stamp", textContent: t(res.status) }),
      el("p", { textContent: res.message }), rows.length ? el("dl", {}, ...rows) : "",
      ...(res.warnings || []).map(w => el("p", { className: "note", textContent: w })), link(res.openUrl) || "");
    slip.hidden = false;
    slip.scrollIntoView({ block: "nearest" });
  }

  function save(record) {
    logs.unshift(record);
    let other = 0;
    logs = logs.filter(l => l.confirmed || ++other <= 200);
    write("rv_logs", logs);
  }

  function show(view) {
    ["verify", "history", "accounts"].forEach(v => ($("view-" + v).hidden = v !== view));
    document.querySelectorAll("[data-view]").forEach(b => b.classList.toggle("on", b.dataset.view === view));
    if (view === "history") renderLogs();
  }
  function renderLogs() {
    $("logs").replaceChildren(...(logs.length ? logs.map(l => el("li", {},
      el("span", {}, el("strong", { textContent: t(l.status) }), el("br", {}),
        el("small", { textContent: `${l.bankName}, ${l.reference}${l.amount ? `, ${l.amount} ETB` : ""}, ${new Date(l.createdAt).toLocaleString()}` })),
      link(l.openUrl))) : [el("li", { textContent: "No checks yet. Verify a receipt and it appears here." })]));
  }
  function renderAccounts() {
    $("account-list").replaceChildren(...accounts.map(a => el("li", {},
      el("span", { textContent: `${BANKS.find(b => b.id === a.bankId)?.name || a.bankId}: ${a.number}` }),
      el("button", { type: "button", className: "quiet danger", textContent: "Remove",
        onclick: () => { accounts = accounts.filter(x => x !== a); write("rv_accounts", accounts); renderAccounts(); } }))));
  }
  function syncBank() {
    const b = BANKS.find(x => x.id === $("bank").value);
    $("ref-hint").textContent = b.hint;
    $("extra-row").hidden = !b.extra;
    $("extra").value = "";
    if (b.extra) $("extra-label").textContent = b.extra.label;
  }

  $("form-verify").onsubmit = async e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const bank = BANKS.find(b => b.id === f.bank);
    const reference = normalizeReference(bank.id, f.reference);
    const extra = bank.extra ? $("extra").value.trim() : "";
    if (!reference) return toast("Enter the receipt number or link.");
    if (bank.extra?.required && !extra && !/^https?:/i.test(reference)) return toast("Also enter: " + bank.extra.label);
    let account = bank.extra?.field === "account" ? extra : "";
    if (bank.id === "cbe" && !account) account = accounts.find(a => a.bankId === "cbe")?.number || "";

    $("slip").hidden = true;
    $("run").disabled = true;
    $("run").textContent = t("checking");
    try {
      const found = await lookup({ bank: bank.id, reference, account, phone: bank.extra?.field === "phone" ? extra : "" });
      const ids = [reference, found.receipt?.reference].filter(Boolean).map(s => String(s).toUpperCase());
      const duplicate = logs.find(l => l.bankId === bank.id && l.confirmed && l.ids.some(id => ids.includes(id)));
      const out = applyChecks(duplicate && found.status !== "not_found" ? { ...found, status: "verified" } : found,
        { accounts, expectedAmount: Number(f.expectedAmount) || 0, duplicate });
      const record = { bankId: bank.id, bankName: bank.name, reference, ids, status: out.status,
        amount: out.receipt?.amount ?? null, openUrl: out.openUrl, confirmed: out.status === "verified",
        createdAt: new Date().toISOString() };
      save(record);
      renderSlip(out);
      if (out.status === "manual_check") {
        const btn = el("button", { type: "button", textContent: "I checked it, mark as accepted",
          onclick: () => { record.confirmed = true; write("rv_logs", logs); btn.disabled = true; toast("Saved. You will be warned if it is used again."); } });
        $("slip").append(el("p", {}, btn));
      }
    } catch (err) {
      toast(err.message);
    } finally {
      $("run").disabled = false;
      $("run").textContent = LABELS[lang].run || "Verify receipt";
    }
  };

  $("form-account").onsubmit = e => {
    e.preventDefault();
    const number = e.target.number.value.replace(/[\s-]/g, "");
    if (!/^\+?\d{8,16}$/.test(number)) return toast("Enter the full account or phone number.");
    accounts.push({ bankId: $("acc-bank").value, number });
    write("rv_accounts", accounts);
    e.target.number.value = "";
    renderAccounts();
  };

  $("csv").onclick = () => {
    // Prefix formula characters so spreadsheets don't execute them.
    const cell = v => `"${String(v ?? "").replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
    const csv = [["date", "bank", "reference", "status", "amount"],
      ...logs.map(l => [l.createdAt, l.bankName, l.reference, l.status, l.amount])]
      .map(r => r.map(cell).join(",")).join("\n");
    const a = el("a", { href: URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" })), download: "receipts.csv" });
    a.click();
  };
  $("lang").onclick = () => { lang = lang === "en" ? "am" : "en"; localStorage.setItem("rv_lang", lang); translate(); };
  $("bank").onchange = syncBank;
  document.querySelectorAll("[data-view]").forEach(b => (b.onclick = () => show(b.dataset.view)));

  for (const id of ["bank", "acc-bank"]) {
    $(id).replaceChildren(...["wallet", "bank"].map(g => el("optgroup", { label: g === "wallet" ? "Wallets" : "Banks" },
      ...BANKS.filter(b => b.group === g).map(b => el("option", { value: b.id, textContent: b.name })))));
  }
  translate(); syncBank(); renderAccounts(); show("verify");
})();
