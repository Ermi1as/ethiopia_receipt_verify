(() => {
  const DB_KEY = "rv_gh_v4_db";
  const SESS_KEY = "rv_gh_v4_sess";
  const CHEKI_API = "https://cheki.et";

  const PROVIDERS = [
    { id: "telebirr", name: "Telebirr", short: "TB", category: "wallets", icon: "./assets/icons/telebirr.svg", color: "#0d6e6e", accountHint: "" },
    { id: "cbe-birr", name: "CBE Birr", short: "CB", category: "wallets", icon: "./assets/icons/cbe.svg", color: "#1e3a8a", accountHint: "Phone number (+2519... or 09...)" },
    { id: "m-pesa", name: "M-Pesa Ethiopia", short: "MP", category: "wallets", icon: "./assets/icons/mpesa.svg", color: "#15803d", accountHint: "" },
    { id: "ebirr", name: "eBirr", short: "EB", category: "wallets", icon: "./assets/icons/ebirr.svg", color: "#0369a1", accountHint: "" },
    { id: "kaafi", name: "KAAFI", short: "KF", category: "wallets", icon: "./assets/icons/ebirr.svg", color: "#0369a1", accountHint: "" },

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

  let currentRoute = "verify";
  let currentCat = "all";
  const $ = id => document.getElementById(id);

  function getProvider(id) {
    return PROVIDERS.find(p => p.id === id) || {
      id, name: id, short: id.slice(0, 3).toUpperCase(), category: "banks",
      icon: "./assets/icons/bank.svg", color: "#0d6e6e", accountHint: ""
    };
  }

  function renderBankBadge(p) {
    return `<span class="bank-icon-badge" style="background:${p.color || "#0d6e6e"};"><img src="${p.icon}" alt="${esc(p.name)}" onerror="this.style.display='none'" /><span>${esc(p.short)}</span></span>`;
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

  function makeApiKey() {
    const a = new Uint8Array(20);
    crypto.getRandomValues(a);
    return "rv_live_" + Array.from(a).map(b => b.toString(16).padStart(2, "0")).join("").slice(0, 28);
  }

  function normalizePhone(raw) {
    let p = String(raw || "").replace(/\s+/g, "").trim();
    if (p.startsWith("+251")) return p;
    if (p.startsWith("251")) return "+" + p;
    if (p.startsWith("0")) return "+251" + p.slice(1);
    if (/^9\d{8}$/.test(p)) return "+251" + p;
    return p;
  }

  function esc(s) {
    return String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  }

  function buildOfficialUrl(bankId, reference, accountNumber) {
    const ref = String(reference || "").trim();
    if (!ref) return "";
    if (/^https?:\/\//i.test(ref)) return ref;
    if (["cbe", "dashen", "zemen", "zamzam"].includes(bankId)) {
      const q = new URLSearchParams({ bank: bankId, reference: ref });
      if (accountNumber) q.set("account", String(accountNumber).replace(/[\s-]/g, ""));
      return `${CHEKI_API}/api/receipt?${q.toString()}`;
    }
    if (bankId === "telebirr") {
      return `https://transactioninfo.ethiotelecom.et/receipt/${encodeURIComponent(ref)}`;
    }
    return "";
  }

  // Parse official Telebirr receipt HTML when reachable in browser
  function parseTelebirrHtml(htmlText, ref) {
    if (!htmlText || typeof htmlText !== "string") return null;
    const cleanText = htmlText.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    const hasInvoice = new RegExp(ref.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i").test(cleanText);
    const hasCompleted = /completed/i.test(cleanText);
    if (!hasInvoice || !hasCompleted) return null;

    const amountMatch = cleanText.match(/(\d+(?:\.\d+)?)\s*Birr/i);
    const payerMatch = cleanText.match(/Payer\s*telebirr\s*no\.?\s*([0-9*+]+)/i);
    const receiverMatch = cleanText.match(/Credited\s*party\s*account\s*no\.?\s*([0-9*+]+)/i);
    const dateMatch = cleanText.match(/(\d{2}-\d{2}-\d{4}\s+\d{2}:\d{2}:\d{2})/);

    return {
      verified: true,
      amount: amountMatch ? amountMatch[1] : null,
      currency: "ETB",
      payerPhone: payerMatch ? payerMatch[1] : null,
      receiverPhone: receiverMatch ? receiverMatch[1] : null,
      date: dateMatch ? dateMatch[1] : null,
      transactionStatus: "Completed"
    };
  }

  async function verifyReceiptSmart(bankId, ref, acctVal) {
    const officialUrl = buildOfficialUrl(bankId, ref, acctVal);
    let upstreamData = {};
    let httpStatus = 502;

    try {
      const r = await fetch(`${CHEKI_API}/api/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify({ bank: bankId, reference: ref, ...(acctVal ? { accountNumber: acctVal } : {}) })
      });
      httpStatus = r.status;
      upstreamData = await r.json().catch(() => ({}));
    } catch (err) {
      upstreamData = { success: false, verified: false, error: err.message || "Network error" };
    }

    let verified =
      httpStatus >= 200 &&
      httpStatus < 300 &&
      upstreamData.success === true &&
      upstreamData.verified === true &&
      upstreamData.decodedOnly !== true &&
      upstreamData.parsed !== true;

    let parsedReceipt = null;
    if (!verified && bankId === "telebirr" && officialUrl) {
      try {
        const directRes = await fetch(officialUrl, { method: "GET" });
        if (directRes.ok) {
          const txt = await directRes.text();
          parsedReceipt = parseTelebirrHtml(txt, ref);
          if (parsedReceipt && parsedReceipt.verified) {
            verified = true;
            upstreamData = { ...upstreamData, ...parsedReceipt, source: "telebirr_receipt_page" };
          }
        }
      } catch (_) {}
    }

    const receiptUrl = upstreamData.sourceUrl || upstreamData.fallbackUrl || officialUrl;
    return { verified, httpStatus, upstreamData, receiptUrl };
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
  }

  function syncAccHint() {
    const p = getProvider($("acc-bank").value);
    $("acc-hint").textContent = p.accountHint || "";
    $("acc-num").placeholder = p.accountHint || "Account number or phone";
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

    const used = user.usedThisMonth || 0;
    const quota = user.monthlyQuota || 100;
    $("dev-plan").textContent = user.plan;
    $("dev-quota-sub").textContent = `${quota} checks per month`;
    $("dev-usage-val").textContent = `${used} of ${quota} checks`;
    $("dev-progress").style.width = `${Math.min(100, (used / Math.max(1, quota)) * 100)}%`;

    const keys = user.apiKeys || [];
    $("api-keys-list").innerHTML = keys.length
      ? keys.map(k => `
        <div class="req-row">
          <div>
            <strong>${esc(k.name)}</strong>
            <div class="hint"><code>${esc(k.prefix)}</code> · ${esc(k.status)}</div>
          </div>
          ${k.status === "active"
            ? `<button class="btn-link-danger" type="button" data-revoke="${esc(k.id)}">Revoke</button>`
            : `<span class="badge b-err">Revoked</span>`}
        </div>`).join("")
      : '<div class="hint">No API keys yet.</div>';

    $("api-keys-list").querySelectorAll("button[data-revoke]").forEach(btn => {
      btn.onclick = () => {
        updateUser(u => {
          const item = (u.apiKeys || []).find(k => k.id === btn.dataset.revoke);
          if (item) item.status = "revoked";
        });
        renderAll();
      };
    });

    $("curl-box").textContent =
      `curl -X POST "${CHEKI_API}/api/verify" \
` +
      `  -H "Content-Type: application/json" \
` +
      `  -d '{"bank": "telebirr", "reference": "DLE9JR4PK9"}'`;

    const reqs = user.requests || [];
    const reqHtml = reqs.length
      ? reqs.map(r => {
        const prov = getProvider(r.bankId);
        const pillCls = r.status === "verified" ? "b-ok" : (r.status === "checked_before" || r.status === "receipt_ready" ? "b-warn" : "b-err");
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
              <span class="badge ${pillCls}">${esc(r.status)}</span>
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
      const curUser = getUser();
      if (!curUser) return;

      const bankId = $("v-bank").value;
      const provider = getProvider(bankId);
      const ref = $("v-ref").value.trim();
      if (!ref) return;

      const btn = $("btn-run-verify");
      btn.disabled = true;
      btn.textContent = "Verifying...";

      const matchedAcct = (curUser.receivingAccounts || []).find(a => a.bankId === bankId);
      const acctVal = matchedAcct ? matchedAcct.accountOrPhone : "";

      const { verified, httpStatus, upstreamData, receiptUrl } = await verifyReceiptSmart(bankId, ref, acctVal);
      btn.disabled = false;
      btn.textContent = "Verify receipt";

      const priorCount = (curUser.requests || []).filter(
        item => item.bankId === bankId && String(item.reference || "").toLowerCase() === ref.toLowerCase()
      ).length;

      let statusBadge = "not_verified";
      if (verified) {
        statusBadge = priorCount > 0 ? "checked_before" : "verified";
      } else if (upstreamData.fallbackUrl) {
        statusBadge = "receipt_ready";
      } else if (httpStatus === 422) {
        statusBadge = "validation_error";
      }

      const rec = {
        id: String(Date.now()),
        bankId,
        bankName: provider.name,
        reference: ref,
        status: statusBadge,
        verified,
        amount: upstreamData.amount ?? null,
        currency: upstreamData.currency || "ETB",
        receiptUrl: receiptUrl || null,
        error: upstreamData.error || null,
        createdAt: new Date().toISOString()
      };

      updateUser(u => {
        u.usedThisMonth = (u.usedThisMonth || 0) + 1;
        u.requests = u.requests || [];
        u.requests.unshift(rec);
        if (u.requests.length > 100) u.requests.length = 100;
      });

      $("verify-box").classList.remove("hidden");
      $("verify-headline").textContent = verified
        ? "Receipt verified"
        : (receiptUrl ? "Official receipt link ready" : "Not verified");
      $("verify-status-pill").textContent = statusBadge;
      $("verify-status-pill").className = "badge " + (verified ? "b-ok" : (receiptUrl ? "b-warn" : "b-err"));
      $("verify-sub").textContent = rec.error || `${provider.name} · ${ref}`;

      const parsedCard = $("verify-parsed-card");
      if (upstreamData.amount != null || upstreamData.payerPhone || upstreamData.receiverPhone || upstreamData.date) {
        parsedCard.classList.remove("hidden");
        parsedCard.innerHTML = [
          upstreamData.amount != null ? `<strong>Amount:</strong> ${esc(upstreamData.amount)} ${esc(upstreamData.currency || "ETB")}` : "",
          upstreamData.payerPhone ? `<strong>Payer:</strong> ${esc(upstreamData.payerPhone)}` : "",
          upstreamData.receiverPhone ? `<strong>Receiver:</strong> ${esc(upstreamData.receiverPhone)}` : "",
          upstreamData.date ? `<strong>Date:</strong> ${esc(upstreamData.date)}` : ""
        ].filter(Boolean).join(" · ");
      } else {
        parsedCard.classList.add("hidden");
      }

      $("verify-open-wrap").innerHTML = receiptUrl
        ? `<a class="btn-primary" style="display:inline-flex;align-items:center;gap:8px;margin-top:0;text-decoration:none;" href="${esc(receiptUrl)}" target="_blank" rel="noopener">Download / Open Official Receipt</a>`
        : "";
      $("verify-json").textContent = JSON.stringify({
        ok: true,
        verified,
        status: statusBadge,
        bank: provider.name,
        reference: ref,
        receiptUrl: receiptUrl || null,
        response: upstreamData
      }, null, 2);

      if ($("v-auto-open").checked && receiptUrl && verified) {
        window.open(receiptUrl, "_blank", "noopener,noreferrer");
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
      const quotas = { "Free": 100, "Starter": 1000, "3 month": 5000 };
      updateUser(u => {
        u.plan = plan;
        u.monthlyQuota = quotas[plan] || 100;
        u.planStatus = plan === "Free" ? "Active" : "Waiting for payment";
        u.paidOn = plan === "Free" ? new Date().toISOString().slice(0, 10) : null;
      });
      $("sub-msg").textContent = "Plan updated.";
      renderAll();
    };

    $("form-new-key").onsubmit = e => {
      e.preventDefault();
      if (!getUser()) return;
      const name = $("key-name").value.trim() || "API Key";
      const rawKey = makeApiKey();
      updateUser(u => {
        u.apiKeys = u.apiKeys || [];
        u.apiKeys.unshift({
          id: String(Date.now()),
          name,
          prefix: rawKey.slice(0, 14) + "...",
          status: "active",
          createdAt: new Date().toISOString()
        });
      });
      $("key-name").value = "";
      $("new-key-alert").classList.remove("hidden");
      $("new-key-alert").innerHTML = `New API key (shown once): <code>${esc(rawKey)}</code>`;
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
