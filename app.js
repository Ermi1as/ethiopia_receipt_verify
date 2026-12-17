(function () {
  const providerEl = document.getElementById("provider");
  const inputEl = document.getElementById("receiptInput");
  const amountEl = document.getElementById("expectedAmount");
  const autoOpenEl = document.getElementById("autoOpen");
  const verifyBtn = document.getElementById("verifyBtn");
  const resultBox = document.getElementById("resultBox");
  const historyList = document.getElementById("historyList");
  const clearHistoryBtn = document.getElementById("clearHistoryBtn");

  // Settings modal elements
  const menuBtn = document.getElementById("menuBtn");
  const settingsModal = document.getElementById("settingsModal");
  const closeModalBtn = document.getElementById("closeModalBtn");
  const proxyUrlInput = document.getElementById("proxyUrlInput");
  const saveSettingsBtn = document.getElementById("saveSettingsBtn");

  const HISTORY_KEY = "rv_history_v1";
  const PROXY_KEY = "rv_proxy_url_v1";

  function getProxyUrl() {
    return localStorage.getItem(PROXY_KEY) || (window.APP_CONFIG && window.APP_CONFIG.PROXY_URL) || "";
  }

  function loadHistory() {
    try {
      return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    } catch {
      return [];
    }
  }

  function saveHistory(items) {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, 15)));
  }

  function renderHistory() {
    const items = loadHistory();
    if (!items.length) {
      historyList.innerHTML = `<li class="empty-state">No receipts checked yet.</li>`;
      return;
    }
    historyList.innerHTML = items
      .map(
        (item) => `
        <li class="history-item">
          <div>
            <strong>${escapeHtml(item.provider.toUpperCase())}</strong> &middot; <code>${escapeHtml(item.ref)}</code>
          </div>
          ${item.url ? `<a href="${escapeAttr(item.url)}" target="_blank" rel="noopener">Open</a>` : ""}
        </li>`
      )
      .join("");
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function escapeAttr(str) {
    return escapeHtml(str);
  }

  function renderResult(res) {
    resultBox.className = `result-box ${res.status}`;
    const btnHtml = res.url
      ? `<a class="btn-receipt" href="${escapeAttr(res.url)}" target="_blank" rel="noopener">Download / Open Official Receipt</a>`
      : "";

    const amountLine =
      typeof res.amount === "number" && !Number.isNaN(res.amount)
        ? `<div><strong>Detected amount:</strong> ${res.amount.toFixed(2)} ETB</div>`
        : "";

    resultBox.innerHTML = `
      <div class="result-header">
        <span class="result-title">${escapeHtml(res.title)}</span>
        <span class="provider-pill">${escapeHtml(res.provider.toUpperCase())}</span>
      </div>
      <div class="result-meta">${escapeHtml(res.message)}</div>
      ${res.ref ? `<div class="ref-box"><strong>Reference:</strong> ${escapeHtml(res.ref)}${amountLine}</div>` : ""}
      ${btnHtml}
    `;
  }

  async function handleVerify() {
    verifyBtn.disabled = true;
    verifyBtn.textContent = "Verifying...";

    try {
      const result = await window.ReceiptVerifier.verifyReceipt({
        provider: providerEl.value,
        rawInput: inputEl.value,
        expectedAmount: amountEl.value.trim() || null,
        proxyUrl: getProxyUrl()
      });

      renderResult(result);

      if (result.ref) {
        const items = loadHistory().filter((x) => !(x.ref === result.ref && x.provider === result.provider));
        items.unshift({
          provider: result.provider,
          ref: result.ref,
          url: result.url,
          ts: Date.now()
        });
        saveHistory(items);
        renderHistory();
      }

      if (autoOpenEl.checked && result.status === "verified" && result.url) {
        window.open(result.url, "_blank", "noopener");
      }
    } finally {
      verifyBtn.disabled = false;
      verifyBtn.textContent = "Verify receipt";
    }
  }

  verifyBtn.addEventListener("click", handleVerify);

  clearHistoryBtn.addEventListener("click", () => {
    localStorage.removeItem(HISTORY_KEY);
    renderHistory();
  });

  // Settings modal handlers
  menuBtn.addEventListener("click", () => {
    proxyUrlInput.value = getProxyUrl();
    settingsModal.classList.remove("hidden");
  });

  closeModalBtn.addEventListener("click", () => {
    settingsModal.classList.add("hidden");
  });

  saveSettingsBtn.addEventListener("click", () => {
    localStorage.setItem(PROXY_KEY, proxyUrlInput.value.trim());
    settingsModal.classList.add("hidden");
  });

  renderHistory();
})();
