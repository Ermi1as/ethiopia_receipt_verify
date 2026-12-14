"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const store = sessionStorage;
  let token = store.getItem("rv_token"), user = null, banks = [], mode = "login";
  let lang = localStorage.getItem("rv_lang") || "en";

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
  Object.assign(LABELS.en, { signin: "Sign in", create: "Create account" });
  const english = new Map([...document.querySelectorAll("[data-t]")].map(e => [e, e.textContent]));
  const t = k => LABELS[lang][k] || LABELS.en[k] || k;

  function translate() {
    english.forEach((en, e) => { e.textContent = LABELS[lang][e.dataset.t] || en; });
    document.documentElement.lang = lang;
    $("lang").textContent = lang === "en" ? "አማርኛ" : "English";
    setMode(mode);
  }
  function el(tag, props, ...kids) {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...kids.filter(Boolean));
    return e;
  }
  const link = url => /^https?:\/\//i.test(url || "") &&
    el("a", { href: url, target: "_blank", rel: "noopener noreferrer", textContent: t("open") });

  let toastTimer;
  function toast(message) {
    $("toast").textContent = message; $("toast").hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => ($("toast").hidden = true), 5000);
  }

  async function api(path, method = "GET", body) {
    let r;
    try {
      r = await fetch(path, { method, headers: { "Content-Type": "application/json",
        ...(token ? { Authorization: "Bearer " + token } : {}) }, body: body && JSON.stringify(body) });
    } catch { throw new Error("No connection to the server."); }
    const data = await r.json().catch(() => ({}));
    if (r.status === 401 && token && path !== "/api/auth/login") signOut();
    if (!r.ok) throw new Error(data.error || `Request failed (${r.status}).`);
    return data;
  }

  /** Submit handler with busy state and error reporting. */
  function onSubmit(id, fn) {
    $(id).addEventListener("submit", async e => {
      e.preventDefault();
      const form = e.target, btn = form.querySelector("button.primary");
      btn.disabled = true;
      try { await fn(Object.fromEntries(new FormData(form)), form, btn); }
      catch (err) { toast(err.message); }
      finally { btn.disabled = false; }
    });
  }

  function setMode(m) {
    mode = m;
    document.querySelectorAll("[data-mode]").forEach(b => b.classList.toggle("on", b.dataset.mode === m));
    document.querySelectorAll(".reg").forEach(e => (e.hidden = m !== "register"));
    $("auth-submit").textContent = t(m === "login" ? "signin" : "create");
  }

  function show(view) {
    ["auth", "verify", "history", "accounts", "settings"].forEach(v => ($("view-" + v).hidden = v !== view));
    $("nav").hidden = view === "auth";
    document.querySelectorAll("[data-view]").forEach(b => b.classList.toggle("on", b.dataset.view === view));
    if (view === "history") loadLogs().catch(e => toast(e.message));
  }
  function signedIn(data) {
    token = data.token; store.setItem("rv_token", token); user = data.user; renderUser();
  }
  function signOut() { token = null; user = null; store.removeItem("rv_token"); $("slip").hidden = true; show("auth"); }

  const bankName = id => banks.find(b => b.id === id)?.name || id;
  const removeButton = (label, path) => el("button", { type: "button", className: "quiet danger", textContent: label,
    onclick: async () => {
      if (!confirm(label + "?")) return;
      try { user = (await api(path, "DELETE")).user; renderUser(); } catch (e) { toast(e.message); }
    } });

  function renderUser() {
    $("account-list").replaceChildren(...user.accounts.map(a => el("li", {},
      el("span", { textContent: `${bankName(a.bankId)}: ${a.number}` }), removeButton("Remove", "/api/accounts/" + a.id))));
    $("key-list").replaceChildren(...user.apiKeys.map(k => el("li", {},
      el("span", { textContent: `${k.name} (${k.prefix}) ${k.status}` }),
      k.status === "active" && removeButton("Revoke", "/api/keys/" + k.id))));
    const u = user.usage;
    $("usage").textContent = `${user.plan} plan: ${u.used} of ${u.limit} checks used. Resets ${u.resetsOn}.` +
      (user.pendingPlan ? ` ${user.pendingPlan} is waiting for payment approval.` : "");
    $("meter").value = (u.used / u.limit) * 100;
    const f = $("form-profile");
    f.businessName.value = user.businessName; f.email.value = user.email;
    $("curl").textContent = `curl -X POST ${location.origin}/api/v1/verify \\\n  -H "x-api-key: YOUR_KEY" \\\n` +
      `  -H "Content-Type: application/json" \\\n  -d '{"bank":"telebirr","reference":"DET0SAMPLE","expectedAmount":500}'`;
  }

  function syncBank() {
    const b = banks.find(x => x.id === $("bank").value);
    if (!b) return;
    $("ref-hint").textContent = b.hint;
    $("extra-row").hidden = !b.extra;
    $("extra").value = "";
    if (b.extra) $("extra-label").textContent = b.extra.label;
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

  let logs = [];
  async function loadLogs() {
    logs = (await api("/api/logs")).logs;
    $("logs").replaceChildren(...(logs.length ? logs.map(l => el("li", {},
      el("span", {}, el("strong", { textContent: t(l.status) }), el("br", {}),
        el("small", { textContent: `${l.bankName}, ${l.reference}${l.amount ? `, ${l.amount} ETB` : ""}, ${new Date(l.createdAt).toLocaleString()}` })),
      link(l.openUrl))) : [el("li", { textContent: "No checks yet. Verify a receipt and it appears here." })]));
  }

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
  $("logout").onclick = signOut;
  $("bank").onchange = syncBank;
  document.querySelectorAll("[data-mode]").forEach(b => (b.onclick = () => setMode(b.dataset.mode)));
  document.querySelectorAll("[data-view]").forEach(b => (b.onclick = () => show(b.dataset.view)));

  onSubmit("form-auth", async (f, form) => {
    if (mode === "register" && f.pin !== f.pin2) throw new Error("PINs do not match.");
    signedIn(await api("/api/auth/" + mode, "POST", f));
    form.reset(); show("verify");
  });
  onSubmit("form-verify", async (f, _form, btn) => {
    const b = banks.find(x => x.id === f.bank);
    if (b.extra) f[b.extra.field === "phone" ? "phoneNumber" : "accountNumber"] = $("extra").value;
    $("slip").hidden = true; btn.textContent = t("checking");
    try {
      const res = await api("/api/verify", "POST", f);
      user.usage = res.usage; renderUser(); renderSlip(res);
    } finally { btn.textContent = LABELS[lang].run || "Verify receipt"; }
  });
  onSubmit("form-account", async (f, form) => { user = (await api("/api/accounts", "POST", f)).user; renderUser(); form.number.value = ""; });
  onSubmit("form-profile", async f => { user = (await api("/api/profile", "POST", f)).user; renderUser(); toast("Profile saved."); });
  onSubmit("form-plan", async f => { user = (await api("/api/plan", "POST", f)).user; renderUser(); toast("Plan request saved."); });
  onSubmit("form-pin", async (f, form) => { signedIn(await api("/api/pin", "POST", f)); form.reset(); toast("PIN changed."); });
  onSubmit("form-key", async (f, form) => {
    const res = await api("/api/keys", "POST", f);
    user = res.user; renderUser(); form.reset();
    $("new-key").textContent = "Copy this key now. It is shown only once: " + res.apiKey; $("new-key").hidden = false;
  });

  (async () => {
    translate();
    try {
      banks = (await api("/api/v1/providers")).providers;
      for (const id of ["bank", "acc-bank"]) {
        $(id).replaceChildren(...["wallet", "bank"].map(g => el("optgroup", { label: g === "wallet" ? "Wallets" : "Banks" },
          ...banks.filter(b => b.group === g).map(b => el("option", { value: b.id, textContent: b.name })))));
      }
      syncBank();
      if (token) { user = (await api("/api/me")).user; renderUser(); return show("verify"); }
    } catch (e) { toast(e.message); }
    show("auth");
  })();
})();
