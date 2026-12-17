// Core receipt parsing & verification helpers (works on both GitHub Pages and with an optional proxy)
(function (global) {
  function extractReceiptDetails(provider, rawText) {
    const text = String(rawText || "").trim();
    if (!text) {
      return { ref: "", url: "", amount: null, provider };
    }

    // 1. Extract URL if the user pasted a full link or SMS containing a link
    const urlMatch = text.match(/https?:\/\/[^\s<>"']+/i);
    const extractedUrl = urlMatch ? urlMatch[0] : "";

    // 2. Extract amount in ETB/Birr from pasted SMS text if present
    const amtMatch = text.match(
      /(?:ETB|Birr)\s*([\d,]+(?:\.\d{1,2})?)|([\d,]+(?:\.\d{1,2})?)\s*(?:ETB|Birr)/i
    );
    const parsedAmount = amtMatch
      ? parseFloat((amtMatch[1] || amtMatch[2]).replace(/,/g, ""))
      : null;

    // 3. Extract reference number
    let ref = "";
    if (extractedUrl) {
      const parts = extractedUrl.split("?")[0].split("/").filter(Boolean);
      ref = parts[parts.length - 1] || "";
    } else {
      const idMatch = text.match(/\b[A-Z0-9_-]{6,25}\b/i);
      ref = idMatch ? idMatch[0] : text.replace(/\s+/g, "");
    }
    ref = ref.trim().toUpperCase();

    // 4. Build official receipt URL if not already provided
    let receiptUrl = extractedUrl;
    if (!receiptUrl && ref) {
      if (provider === "telebirr") {
        receiptUrl = `https://transactioninfo.ethiotelecom.et/receipt/${encodeURIComponent(ref)}`;
      } else if (provider === "cbe") {
        receiptUrl = `https://mbreciept.cbe.com.et/${encodeURIComponent(ref)}`;
      }
    }

    return {
      provider,
      ref,
      url: receiptUrl,
      amount: parsedAmount
    };
  }

  function validateReferenceFormat(ref) {
    return /^[A-Z0-9_-]{6,25}$/i.test(String(ref || "").trim());
  }

  async function verifyReceipt({ provider, rawInput, expectedAmount, proxyUrl }) {
    const details = extractReceiptDetails(provider, rawInput);
    if (!details.ref) {
      return {
        status: "error",
        title: "Missing Reference",
        message: "Please enter a receipt number, link, or SMS text.",
        ...details
      };
    }

    const expected = expectedAmount !== null && expectedAmount !== "" ? parseFloat(expectedAmount) : null;

    // If an optional backend/Worker proxy URL is configured, call it first
    if (proxyUrl && /^https?:\/\//i.test(proxyUrl)) {
      try {
        const res = await fetch(proxyUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            provider: details.provider,
            ref: details.ref,
            url: details.url,
            expectedAmount: expected
          })
        });
        if (res.ok) {
          const data = await res.json();
          if (data && typeof data.verified === "boolean") {
            return {
              status: data.verified ? "verified" : "warning",
              title: data.verified ? "Verified" : "Not Confirmed",
              message: data.reason || (data.verified ? "Receipt confirmed by verification service." : "Please open the official receipt to confirm."),
              ref: details.ref,
              url: data.receiptUrl || details.url,
              amount: data.amount ?? details.amount,
              provider: details.provider
            };
          }
        }
      } catch (_err) {
        // Fall through cleanly to client-side verification
      }
    }

    // Pure GitHub Pages / client-side verification
    const validFormat = validateReferenceFormat(details.ref);
    const hasSmsAmount = typeof details.amount === "number" && !Number.isNaN(details.amount);
    const amountMatches =
      expected === null || !hasSmsAmount || Math.abs(details.amount - expected) < 0.01;

    if (!validFormat) {
      return {
        status: "error",
        title: "Invalid Reference",
        message: "The receipt reference format looks invalid. Double-check the code or link.",
        ...details
      };
    }

    if (!amountMatches) {
      return {
        status: "error",
        title: "Amount Mismatch",
        message: `Expected ${expected.toFixed(2)} ETB, but detected ${details.amount.toFixed(2)} ETB in the pasted text.`,
        ...details
      };
    }

    return {
      status: "verified",
      title: "Ready to Confirm",
      message: details.url
        ? "Reference format checked. Click below to open the official receipt and confirm the receiver and amount."
        : "Reference format looks valid. Confirm payment inside your bank app or SMS.",
      ...details
    };
  }

  global.ReceiptVerifier = {
    extractReceiptDetails,
    validateReferenceFormat,
    verifyReceipt
  };
})(window);
