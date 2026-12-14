(() => {
  const DB_KEY = "rv_gh_v5_db";
  const SESS_KEY = "rv_gh_v5_sess";
  const API = String(window.API_URL || "").replace(/\/+$/, "");
  const CHEKI = "https://cheki.et";
  const BANK_HOSTS = [
    "mbreciept.cbe.com.et", "mb.cbe.com.et", "apps.cbe.com.et", "cbepay1.cbe.com.et",
    "transactioninfo.ethiotelecom.et", "cs.bankofabyssinia.com", "receipts.dashenbanksc.com",
    "awashpay.awashbank.com", "share.zemenbank.com", "receipts.siinqeebank.com",
    "receipt.ebirr.com", "transinfo.wegagenbanksc.com.et", "abaymobile.com.et",
    "transaction.amharabank.com.et", "receipt.amharabank.com.et", "online.bunnabanksc.com",
    "receipt-backend.zamzambank.com.et", "receipt.hijradigital.com", "invoice.rammisbank.et"
  ];

  const PROVIDERS = [
    { id: "telebirr", name: "Telebirr", short: "TB", category: "wallets", icon: "./assets/icons/telebirr.svg", color: "#0d6e6e", accountHint: "" },
    { id: "cbebirr", name: "CBE Birr", short: "CB", category: "wallets", icon: "./assets/icons/cbe.svg", color: "#1e3a8a", accountHint: "Phone number (+2519... or 09...)" },
    { id: "mpesa", name: "M-Pesa Ethiopia", short: "MP", category: "wallets", icon: "./assets/icons/mpesa.svg", color: "#15803d", accountHint: "" },
    { id: "ebirr", name: "eBirr", short: "EB", category: "wallets", icon: "./assets/icons/ebirr.svg", color: "#0369a1", accountHint: "" },
    { id: "kaafi", name: "KAAFI Microfinance", short: "KF", category: "wallets", icon: "./assets/icons/ebirr.svg", color: "#0369a1", accountHint: "" },

    { id: "cbe", name: "Commercial Bank of Ethiopia", short: "CBE", category: "core", icon: "./assets/icons/cbe.svg", color: "#1e3a8a", accountHint: "Your full CBE account number (13 digits)." },
    { id: "boa", name: "Bank of Abyssinia", short: "BOA", category: "core", icon: "./assets/icons/bank.svg", color: "#b45309", accountHint: "Last 5 account digits or full BOA account number." },
    { id: "dashen", name: "Dashen Bank", short: "DSH", category: "core", icon: "./assets/icons/bank.svg", color: "#1d4ed8", accountHint: "" },
    { id: "zemen", name: "Zemen Bank", short: "ZMN", category: "core", icon: "./assets/icons/bank.svg", color: "#be123c", accountHint: "" },
    { id: "zamzam", name: "ZamZam Bank", short: "ZZM", category: "core", icon: "./assets/icons/bank.svg", color: "#047857", accountHint: "" },
    { id: "awash", name: "Awash Bank", short: "AWS", category: "core", icon: "./assets/icons/bank.svg", color: "#0f766e", accountHint: "" },

    { id: "siinqee", name: "Siinqee Bank", short: "SNQ", category: "banks", icon: "./assets/icons/bank.svg", color: "#15803d", accountHint: "" },
    { id: "bunna", name: "Bunna Bank", short: "BNN", category: "banks", icon: "./assets/icons/bank.svg", color: "#7c2d12", accountHint: "" },
    { id: "wegagen", name: "Wegagen Bank", short: "WGG", category: "banks", icon: "./assets/icons/bank.svg", color: "#3730a3", accountHint: "" },
    { id: "abay", name: "Abay Bank", short: "ABY", category: "banks", icon: "./assets/icons/bank.svg", color: "#0369a1", accountHint: "" },
    { id: "hijra", name: "Hijra Bank", short: "HJR", category: "banks", icon: "./assets/icons/bank.svg", color: "#065f46", accountHint: "" },
    { id: "rammis", name: "Rammis Bank", short: "RMS", category: "banks", icon: "./assets/icons/bank.svg", color: "#6d28d9", accountHint: "" },
    { id: "amhara", name: "Amhara Bank", short: "AMH", category: "banks", icon: "./assets/icons/bank.svg", color: "#0e7490", accountHint: "" },
    { id: "nib", name: "Nib International Bank", short: "NIB", category: "banks", icon: "./assets/icons/bank.svg", color: "#9f1239", accountHint: "" },
    { id: "hibret", name: "Hibret Bank", short: "HBR", category: "banks", icon: "./assets/icons/bank.svg", color: "#1e40af", accountHint: "" },
    { id: "oromia", name: "Oromia Bank", short: "ORO", category: "banks", icon: "./assets/icons/bank.svg", color: "#166534", accountHint: "" },
    { id: "berhan", name: "Berhan Bank", short: "BRH", category: "banks", icon: "./assets/icons/bank.svg", color: "#92400e", accountHint: "" },
    { id: "enat", name: "Enat Bank", short: "ENT", category: "banks", icon: "./assets/icons/bank.svg", color: "#be185d", accountHint: "" },
    { id: "tsehay", name: "Tsehay Bank", short: "TSH", category: "banks", icon: "./assets/icons/bank.svg", color: "#0f766e", accountHint: "" },
    { id: "gadaa", name: "Gadaa Bank", short: "GDA", category: "banks", icon: "./assets/icons/bank.svg", color: "#14532d", accountHint: "" },
    { id: "shabelle", name: "Shabelle Bank", short: "SHB", category: "banks", icon: "./assets/icons/bank.svg", color: "#1e3a8a", accountHint: "" },

    { id: "ethswitch", name: "EthSwitch IPS", short: "SW", category: "rails", icon: "./assets/icons/bank.svg", color: "#334155", accountHint: "" },
    { id: "arifpay", name: "ArifPay", short: "AP", category: "rails", icon: "./assets/icons/ebirr.svg", color: "#0284c7", accountHint: "" },
    { id: "santimpay", name: "SantimPay", short: "SP", category: "rails", icon: "./assets/icons/telebirr.svg", color: "#0d9488", accountHint: "" },
    { id: "acsi", name: "ACSI Microfinance", short: "ACS", category: "rails", icon: "./assets/icons/bank.svg", color: "#475569", accountHint: "" },
    { id: "decsi", name: "DECSI Microfinance", short: "DCS", category: "rails", icon: "./assets/icons/bank.svg", color: "#475569", accountHint: "" }
  ];

  const BANK_RULES = {
    telebirr: { hint: "Transaction number, e.g. DLE9JR4PK9", extra: null },
    cbebirr: { hint: "Receipt number (TID) from the SMS", extra: { field: "phone", label: "Payer's phone number", required: true } },
    mpesa: { hint: "Transaction number", extra: null },
    ebirr: { hint: "Receipt link from the SMS", extra: null },
    kaafi: { hint: "eBirr receipt link", extra: null },
    cbe: { hint: "Receipt link (best), or FT number", extra: { field: "account", label: "Receiving account (old FT receipts only)", required: false } },
    boa: { hint: "Reference, e.g. FT25SAMPLE06", extra: { field: "account", label: "Account on the receipt, usually the sender's (last 5 digits)", required: true } },
    dashen: { hint: "16-character FT Ref", extra: null },
    awash: { hint: "Receipt share link from the SMS", extra: null },
    zemen: { hint: "Share link, or Reference No", extra: { field: "account", label: "Payer account, last 8 digits (not needed with a link)", required: false } },
    siinqee: { hint: "Receipt link or Ref (letter case matters)", extra: null },
    wegagen: { hint: "Share link from the receipt", extra: null },
    abay: { hint: "Share link from the receipt", extra: null },
    amhara: { hint: "FT reference", extra: null },
    bunna: { hint: "Receipt link or QR link", extra: null },
    zamzam: { hint: "Number at the end of the receipt link", extra: null },
    hijra: { hint: "Receipt link", extra: null },
    rammis: { hint: "Receipt link", extra: null }
  };

  const TITLES = {
    verified: "Verified ✓",
    already_used: "Already used",
    wrong_receiver: "Wrong receiver",
    wrong_amount: "Wrong amount",
    not_found: "Not found",
    manual_check: "Check the receipt",
    unavailable: "Try again",
    invalid_input: "Check the details"
  };

  let currentRoute = "verify";
  let currentCat = "all";
  const $ = id => document.getElementById(id);
  const tone = s => s === "verified" ? "ok" : (["not_found", "wrong_receiver", "wrong_amount"].includes(s) ? "err" : "warn");
  const httpUrl = u => (typeof u === "string" && /^https?:\/\//i.test(u) ? u : null);
  const digits = s => String(s || "").replace(/\D/g, "");

  function getProvider(id) {
    return PROVIDERS.find(p => p.id === id) || {
      id, name: id, short: id.slice(0, 3).toUpperCase(), category: "banks",
      icon: "./assets/icons/bank.svg", color: "#5b3fd6", accountHint: ""
    };
  }

  function renderBankBadge(p) {
    return `<span class="bank-icon-badge" style="background:${p.color || "#5b3fd6"};"><img src="${p.icon}" alt="${esc(p.name)}" onerror="this.style.display='none'" /><span>${esc(p.short)}</span></span>`;
  }

  function loadDb() {
    try { return JSON.parse(localStorage.getItem(DB_KEY)) || { users: {} }; }
    catch { return { users: {} }; }
  }
  function saveDb(db) { localStorage.setItem(DB_KEY, JSON.stringify(db)); }
  function getSessPhone() { return localStorage.getItem(SESS_KEY) || ""; }
  function setSessPhone(p) { p ? localStorage.setItem(SESS_KEY, p) : localStorage.removeItem(SESS_KEY); }

  function getUser() {
    const p = getSessPhone();
    if (!p) return null;
    return loadDb().users[p] || null;
  }

  function updateUser(fn) {
    const p = getSessPhone();
    const db = loadDb();
    if (!p || !db.users[p]) return null;
    fn(db.users[p]);
    saveDb(db);
    return db.users[p];
  }

  async function sha256(str) {
    const buf = new TextEncoder().encode(String(str));
    const h = await crypto.subtle.digest("SHA-256", buf);
    return Array.from(new Uint8Array(h)).map(b => b.toString(16).padStart(2, "0")).join("");
  }

  function normalizePhone(raw) {
    let p = String(raw || "").replace(/\s+/g, "").trim();
    if (p.startsWith("+251")) return p;
    if (p.startsWith("251")) return "+" + p;
    if (p.startsWith("0")) return "+251" + p.slice(1);
    if (/^9\d{8}$/.test(p)) return "+251" + p;
    return p;
  }

  function normalizeReference(bankId, raw) {
    let ref = String(raw || "").trim();
    const link = ref.match(/https?:\/\/\S+/i);
    if (link) ref = link[0].replace(/[.,;)\]]+$/, "");
    if (bankId === "telebirr") {
      const m = ref.match(/transactioninfo\.ethiotelecom\.et\/receipt\/([A-Za-z0-9]+)/i);
      ref = (m ? m[1] : ref.replace(/\s+/g, "")).toUpperCase();
    }
    return ref;
  }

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
      if (account) q.set("account", digits(account));
      return `${CHEKI}/api/receipt?${q}`;
    }
    return null;
  }

  function parseTelebirrHtml(htmlText, ref) {
    if (!htmlText || typeof htmlText !== "string") return null;
    if (/This request is not correct/i.test(htmlText)) return { found: false, verified: false };
    const cleanText = htmlText.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
    const hasInvoice = new RegExp(ref.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i").test(cleanText);
    const hasCompleted = /completed/i.test(cleanText);
    if (!hasInvoice || !hasCompleted) return null;
    const amtMatch = cleanText.match(/(\d+(?:\.\d+)?)\s*Birr/i);
    const payerMatch = cleanText.match(/Payer\s*telebirr\s*no\.?\s*([0-9*+]+)/i);
    const recvMatch = cleanText.match(/Credited\s*party\s*account\s*no\.?\s*([0-9*+]+)/i);
    const dateMatch = cleanText.match(/(\d{2}-\d{2}-\d{4}\s+\d{2}:\d{2}:\d{2})/);
    return {
      found: true,
      verified: true,
      reference: ref,
      amount: amtMatch ? Number(amtMatch[1]) : null,
      currency: "ETB",
      receiverAccount: recvMatch ? recvMatch[1] : null,
      date: dateMatch ? dateMatch[1] : null
    };
  }

  async function lookup({ bank, reference, account, phone }) {
    const openUrl = officialUrl(bank, reference, account);
    const manual = why => ({
      status: "manual_check",
      receipt: null,
      openUrl,
      message: why + (openUrl ? " Open the official receipt and check the amount, receiver and date." : " Check this payment in your bank app.")
    });

    const body = { bank, reference };
    if (account) body.accountNumber = digits(account);
    if (phone) body.phoneNumber = "251" + digits(phone).replace(/^(251|0)/, "");

    const targetEndpoint = API || `${CHEKI}/api/verify`;
    let http, data;
    try {
      const r = await fetch(targetEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(65000)
      });
      http = r.status;
      data = await r.json().catch(() => null);
    } catch {
      data = null;
    }

    if (data && http === 200 && data.success === true && data.verified === true && !data.decodedOnly && !data.parsed) {
      const receipt = { ...data };
      if (data.bankAccountNumber) receipt.receiverAccount = data.bankAccountNumber;
      if (data.bankAccountName) receipt.receiverName = data.bankAccountName;
      return { status: "verified", message: "Confirmed by the bank.", receipt, openUrl: httpUrl(data.sourceUrl) || openUrl };
    }

    if (bank === "telebirr" && openUrl) {
      try {
        const direct = await fetch(openUrl, { method: "GET", signal: AbortSignal.timeout(12000) });
        if (direct.ok) {
          const parsed = parseTelebirrHtml(await direct.text(), reference);
          if (parsed && parsed.verified) {
            return { status: "verified", message: "Confirmed on Telebirr's receipt page.", receipt: parsed, openUrl };
          }
          if (parsed && parsed.found === false) {
            return { status: "not_found", message: "Telebirr has no receipt with this number.", receipt: null, openUrl };
          }
        }
      } catch (_) {}
    }

    if (!data) return { ...manual("Could not reach the verification service."), status: "unavailable" };
    if (data.fallbackUrl || data.decodedOnly || data.parsed) return manual("This receipt could not be checked automatically.");
    if (http === 422 || http === 404) return { status: "not_found", message: data.error || "No matching receipt.", receipt: null, openUrl };
    return { ...manual(data.error || `The service is having trouble (${http}).`), status: "unavailable" };
  }

  function esc(s) {
    return String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  }

  function openDrawer() {
    $("drawer").classList.remove("hidden");
    $("drawer-backdrop").classList.remove("hidden");
  }
  function closeDrawer() {
    $("drawer").classList.add("hidden");
    $("drawer-backdrop").classList.add("hidden");
  }

  function populateBankSelects() {
    const filtered = currentCat === "all"
      ? PROVIDERS
      : PROVIDERS.filter(p => p.category === currentCat);

    const vSel = $("v-bank");
    const prevV = vSel.value;
    vSel.innerHTML = "";
    (filtered.length ? filtered : PROVIDERS).forEach(p => {
      const o = document.createElement("option");
      o.value = p.id;
      o.textContent = p.name;
      vSel.appendChild(o);
    });
    if ([...vSel.options].some(o => o.value === prevV)) vSel.value = prevV;
    syncSelectedBankPreview();

    const aSel = $("acc-bank");
    const prevA = aSel.value;
    aSel.innerHTML = "";
    PROVIDERS.forEach(p => {
      const o = document.createElement("option");
      o.value = p.id;
      o.textContent = p.name;
      aSel.appendChild(o);
    });
    if (prevA) aSel.value = prevA;
    syncAccHint();
  }

  function syncSelectedBankPreview() {
    const p = getProvider($("v-bank").value);
    $("selected-bank-preview").innerHTML = `${renderBankBadge(p)}<span>${esc(p.name)}</span>`;
    const rule = BANK_RULES[p.id];
    $("v-ref").placeholder = rule?.hint || p.accountHint || "Receipt number or link";
    $("extra-row").classList.toggle("hidden", !rule?.extra);
    $("v-extra").value = "";
    if (rule?.extra) $("extra-label").textContent = rule.extra.label;
  }

  function syncAccHint() {
    const p = getProvider($("acc-bank").value);
    const rule = BANK_RULES[p.id];
    $("acc-hint").textContent = rule?.extra?.label || p.accountHint || "";
    $("acc-num").placeholder = rule?.extra?.label || p.accountHint || "Account number or phone";
  }

  function go(route) {
    currentRoute = route;
    closeDrawer();
    ["verify", "history", "accounts", "subscription", "developers", "settings"].forEach(r => {
      $("view-" + r).classList.toggle("hidden", r !== route);
    });
    document.querySelectorAll(".nav-item[data-route]").forEach(b => {
      b.classList.toggle("active", b.dataset.route === route);
    });
    renderAll();
  }

  function renderAll() {
    const user = getUser();
    const authed = Boolean(user);
    $("view-auth").classList.toggle("hidden", authed);
    $("drawer-user-box").classList.toggle("hidden", !authed);
    $("drawer-logout").classList.toggle("hidden", !authed);
    if (!authed) {
      ["verify", "history", "accounts", "subscription", "developers", "settings"].forEach(r => {
        $("view-" + r).classList.add("hidden");
      });
      return;
    }

    $("view-" + currentRoute).classList.remove("hidden");
    $("drawer-biz").textContent = user.businessName;
    $("drawer-phone").textContent = user.phone;

    $("sub-plan-val").textContent = user.plan;
    $("sub-paid-val").textContent = user.paidOn || "—";
    $("sub-ends-val").textContent = user.endsOn || "—";
    $("sub-status-val").textContent = user.planStatus;
    $("sub-badge").textContent = user.planStatus;
    $("sub-badge").className = "badge " + (user.planStatus === "Active" ? "b-ok" : "b-warn");
    $("sub-select").value = user.plan;

    const accts = user.receivingAccounts || [];
    $("accounts-list").innerHTML = accts.length
      ? accts.map(a => {
        const prov = getProvider(a.bankId);
        return `
          <div class="req-row">
            <div style="display:flex;align-items:center;gap:10px;">
              ${renderBankBadge(prov)}
              <div>
                <strong>${esc(a.bankName)}</strong>
                <div class="hint">${esc(a.accountOrPhone)}</div>
              </div>
            </div>
            <button class="btn-link-danger" type="button" data-rm-acc="${esc(a.id)}">Remove</button>
          </div>`;
      }).join("")
      : '<div class="hint" style="text-align:center;padding:12px;">No accounts saved yet.</div>';

    $("accounts-list").querySelectorAll("button[data-rm-acc]").forEach(btn => {
      btn.onclick = () => {
        updateUser(u => {
          u.receivingAccounts = (u.receivingAccounts || []).filter(a => a.id !== btn.dataset.rmAcc);
        });
        renderAll();
      };
    });

    const month = new Date().toISOString().slice(0, 7);
    if (user.month !== month) { updateUser(u => { u.month = month; u.usedThisMonth = 0; }); user.usedThisMonth = 0; }
    const used = user.usedThisMonth || 0;
    const quota = user.monthlyQuota || 100;
    $("dev-plan").textContent = user.plan;
    $("dev-quota-sub").textContent = `${quota} checks per month`;
    $("dev-usage-val").textContent = `${used} of ${quota} checks`;
    $("dev-progress").style.width = `${Math.min(100, (used / Math.max(1, quota)) * 100)}%`;

    const now = new Date();
    $("dev-reset").textContent = "Resets on " + new Date(now.getFullYear(), now.getMonth() + 1, 1).toDateString();
    $("curl-box").textContent = API
      ? `curl -X POST "${API}" -H "Origin: ${location.origin}" -H "Content-Type: application/json" -d '{"bank":"telebirr","reference":"DLE9JR4PK9"}'`
      : "Add your Worker address in config.js";

    const reqs = user.requests || [];
    const reqHtml = reqs.length
      ? reqs.map(r => {
        const prov = getProvider(r.bankId);
        const pillCls = "b-" + tone(r.status);
        return `
          <div class="req-row">
            <div style="display:flex;align-items:center;gap:10px;">
              ${renderBankBadge(prov)}
              <div>
                <strong>${esc(r.bankName)}</strong>
                <div class="hint"><code>${esc(r.reference)}</code>${r.amount != null ? ` · ${esc(r.amount)} ${esc(r.currency || "ETB")}` : ""}</div>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span class="badge ${pillCls}">${esc(TITLES[r.status] || r.status)}</span>
              ${r.receiptUrl ? `<a class="btn-outline" href="${esc(r.receiptUrl)}" target="_blank" rel="noopener">Download / Open</a>` : ""}
            </div>
          </div>`;
      }).join("")
      : '<div class="hint">No verification requests yet.</div>';

    $("recent-reqs-list").innerHTML = reqHtml;
    $("history-list").innerHTML = reqHtml;

    $("set-biz").value = user.businessName || "";
    $("set-phone").value = user.phone || "";
    $("set-email").value = user.email || "";
    $("set-lang").value = user.language || "English";
  }

  function bindEvents() {
    $("btn-menu").onclick = openDrawer;
    $("btn-close-drawer").onclick = closeDrawer;
    $("drawer-backdrop").onclick = closeDrawer;
    $("brand-home").onclick = () => go("verify");
    $("v-bank").onchange = syncSelectedBankPreview;
    $("acc-bank").onchange = syncAccHint;

    document.querySelectorAll(".nav-item[data-route]").forEach(b => {
      b.onclick = () => go(b.dataset.route);
    });
    document.querySelectorAll("button[data-go]").forEach(b => {
      b.onclick = () => go(b.dataset.go);
    });
    document.querySelectorAll("#cat-filter .cat-pill").forEach(btn => {
      btn.onclick = () => {
        currentCat = btn.dataset.cat;
        document.querySelectorAll("#cat-filter .cat-pill").forEach(x => x.classList.remove("active"));
        btn.classList.add("active");
        populateBankSelects();
      };
    });

    $("auth-tab-register").onclick = () => {
      $("auth-tab-register").classList.add("active");
      $("auth-tab-login").classList.remove("active");
      $("form-register").classList.remove("hidden");
      $("form-login").classList.add("hidden");
      $("auth-msg").textContent = "";
    };
    $("auth-tab-login").onclick = () => {
      $("auth-tab-login").classList.add("active");
      $("auth-tab-register").classList.remove("active");
      $("form-login").classList.remove("hidden");
      $("form-register").classList.add("hidden");
      $("auth-msg").textContent = "";
    };

    $("form-register").onsubmit = async e => {
      e.preventDefault();
      $("auth-msg").textContent = "";
      const businessName = $("reg-biz").value.trim();
      const phone = normalizePhone($("reg-phone").value);
      const pin = $("reg-pin").value.trim();
      const pin2 = $("reg-pin2").value.trim();
      const email = $("reg-email").value.trim();

      if (pin !== pin2) {
        $("auth-msg").textContent = "PINs do not match.";
        return;
      }

      const db = loadDb();
      if (db.users[phone]) {
        $("auth-msg").textContent = "Account already exists for this phone number. Please sign in.";
        return;
      }

      db.users[phone] = {
        businessName,
        phone,
        email,
        language: "English",
        pinHash: await sha256(pin),
        plan: "Free",
        planStatus: "Active",
        paidOn: new Date().toISOString().slice(0, 10),
        endsOn: null,
        monthlyQuota: 100,
        usedThisMonth: 0,
        receivingAccounts: [],
        apiKeys: [],
        requests: []
      };
      saveDb(db);
      setSessPhone(phone);
      go("verify");
    };

    $("form-login").onsubmit = async e => {
      e.preventDefault();
      $("auth-msg").textContent = "";
      const phone = normalizePhone($("log-phone").value);
      const pin = $("log-pin").value.trim();
      const db = loadDb();
      const u = db.users[phone];
      if (!u || u.pinHash !== await sha256(pin)) {
        $("auth-msg").textContent = "Invalid phone number or PIN.";
        return;
      }
      setSessPhone(phone);
      go("verify");
    };

    $("drawer-logout").onclick = () => {
      setSessPhone("");
      closeDrawer();
      renderAll();
    };

    $("drawer-lang").onclick = () => {
      if (!getUser()) return;
      updateUser(u => {
        u.language = u.language === "አማርኛ" ? "English" : "አማርኛ";
      });
      renderAll();
    };

    $("form-verify").onsubmit = async e => {
      e.preventDefault();
      const user = getUser();
      if (!user) return;
      const bankId = $("v-bank").value;
      const provider = getProvider(bankId);
      const rule = BANK_RULES[bankId];
      const reference = normalizeReference(bankId, $("v-ref").value);
      const extra = rule?.extra ? $("v-extra").value.trim() : "";
      if (!reference) return;

      const btn = $("btn-run-verify");
      btn.disabled = true;
      btn.textContent = "Verifying...";
      $("verify-box").classList.add("hidden");

      const accounts = (user.receivingAccounts || []).map(a => ({ bankId: a.bankId, number: a.accountOrPhone }));
      let account = rule?.extra?.field === "account" ? extra : "";
      if (bankId === "cbe" && !account) account = accounts.find(a => a.bankId === "cbe")?.number || "";

      let found;
      if (rule?.extra?.required && !extra && !/^https?:/i.test(reference)) {
        found = { status: "invalid_input", message: "Also enter: " + rule.extra.label, receipt: null, openUrl: null };
      } else {
        try {
          found = await lookup({ bank: bankId, reference, account, phone: rule?.extra?.field === "phone" ? extra : "" });
        } catch {
          found = { status: "unavailable", message: "Could not check. Try again.", receipt: null, openUrl: null };
        }
      }

      const ids = [reference, found.receipt?.reference].filter(Boolean).map(s => String(s).toUpperCase());
      const duplicate = (user.requests || []).find(r => r.bankId === bankId && r.confirmed && r.ids.some(id => ids.includes(id)));
      const out = applyChecks(duplicate && found.status !== "not_found" ? { ...found, status: "verified" } : found,
        { accounts, expectedAmount: Number($("v-amount").value) || 0, duplicate });

      const rec = {
        id: String(Date.now()),
        bankId,
        bankName: provider.name,
        reference,
        ids,
        status: out.status,
        amount: out.receipt?.amount ?? null,
        currency: "ETB",
        receiptUrl: out.openUrl,
        confirmed: out.status === "verified",
        createdAt: new Date().toISOString()
      };

      updateUser(u => {
        if (["verified", "not_found"].includes(out.status)) u.usedThisMonth = (u.usedThisMonth || 0) + 1;
        u.requests = [rec, ...(u.requests || [])];
        let other = 0;
        u.requests = u.requests.filter(r => r.confirmed || ++other <= 100);
      });

      btn.disabled = false;
      btn.textContent = "Verify receipt";
      $("verify-box").className = "result-" + tone(out.status);
      $("verify-box").style.marginTop = "16px";
      $("verify-headline").textContent = TITLES[out.status];
      $("verify-status-pill").textContent = provider.name;
      $("verify-status-pill").className = "badge b-" + tone(out.status);
      $("verify-sub").textContent = [out.message, ...out.warnings].join(" ");

      const r = out.receipt || {};
      const rows = [
        ["Amount", r.amount != null ? `${r.amount} ETB` : ""],
        ["Sender", r.senderName],
        ["Receiver", r.receiverName],
        ["Account", r.receiverAccount],
        ["Date", r.date],
        ["Reference", reference]
      ].filter(row => row[1]);

      if (rows.length) {
        $("verify-parsed-card").classList.remove("hidden");
        $("verify-parsed-card").innerHTML = rows.map(row => `<div><strong>${row[0]}:</strong> ${esc(row[1])}</div>`).join("");
      } else {
        $("verify-parsed-card").classList.add("hidden");
      }

      const url = /^https:\/\//i.test(out.openUrl || "") ? out.openUrl : "";
      $("verify-open-wrap").innerHTML = url
        ? `<a class="btn-primary" style="display:inline-block;margin-top:0;text-decoration:none;" href="${esc(url)}" target="_blank" rel="noopener">Download / Open Official Receipt</a>`
        : "";

      $("verify-actions").innerHTML = "";
      if (out.status === "manual_check") {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "btn-outline";
        b.textContent = "I checked it, mark as accepted";
        b.onclick = () => {
          updateUser(u => { const item = u.requests.find(x => x.id === rec.id); if (item) item.confirmed = true; });
          b.disabled = true;
          b.textContent = "Accepted";
        };
        $("verify-actions").appendChild(b);
      }

      if ($("v-auto-open").checked && url && out.status === "verified") {
        window.open(url, "_blank", "noopener");
      }
      renderAll();
    };

    $("form-add-account").onsubmit = e => {
      e.preventDefault();
      if (!getUser()) return;
      const bankId = $("acc-bank").value;
      const p = getProvider(bankId);
      const accountOrPhone = $("acc-num").value.trim();
      if (!accountOrPhone) return;

      updateUser(u => {
        u.receivingAccounts = u.receivingAccounts || [];
        u.receivingAccounts.unshift({
          id: String(Date.now()),
          bankId,
          bankName: p.name,
          accountOrPhone
        });
      });
      $("acc-num").value = "";
      renderAll();
    };

    $("btn-save-plan").onclick = () => {
      if (!getUser()) return;
      const plan = $("sub-select").value;
      updateUser(u => {
        u.plan = plan;
        u.monthlyQuota = 100;
        u.planStatus = plan === "Free" ? "Active" : "Waiting for payment";
        u.paidOn = null;
      });
      $("sub-msg").textContent = "Plan updated.";
      renderAll();
    };

    $("form-profile").onsubmit = e => {
      e.preventDefault();
      if (!getUser()) return;
      updateUser(u => {
        u.businessName = $("set-biz").value.trim() || u.businessName;
        u.email = $("set-email").value.trim();
        u.language = $("set-lang").value;
      });
      $("prof-msg").textContent = "Saved changes.";
      renderAll();
    };

    $("form-pin").onsubmit = async e => {
      e.preventDefault();
      $("pin-msg").textContent = "";
      $("pin-err").textContent = "";
      const u = getUser();
      if (!u) return;

      const cur = $("pin-cur").value.trim();
      const nw = $("pin-new").value.trim();
      const cf = $("pin-conf").value.trim();

      if ((await sha256(cur)) !== u.pinHash) {
        $("pin-err").textContent = "Current PIN is incorrect.";
        return;
      }
      if (!/^\d{4,8}$/.test(nw) || nw !== cf) {
        $("pin-err").textContent = "New PIN must match confirmation (4 digits).";
        return;
      }

      const nextHash = await sha256(nw);
      updateUser(userObj => { userObj.pinHash = nextHash; });
      $("pin-cur").value = "";
      $("pin-new").value = "";
      $("pin-conf").value = "";
      $("pin-msg").textContent = "PIN updated.";
    };
  }

  document.addEventListener("DOMContentLoaded", () => {
    bindEvents();
    populateBankSelects();
    renderAll();
  });
})();
