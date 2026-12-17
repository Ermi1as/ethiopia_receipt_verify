// Optional Cloudflare Worker proxy if you want server-side fetching for your GitHub Pages site.
// Deploy this to Cloudflare Workers and paste the URL into config.js or the website Settings menu.

export default {
  async fetch(request) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    if (request.method !== "POST") {
      return new Response(JSON.stringify({ verified: false, reason: "Use POST" }), {
        status: 405,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }

    try {
      const { provider, ref } = await request.json();
      let receiptUrl = "";

      if (provider === "telebirr") {
        receiptUrl = `https://transactioninfo.ethiotelecom.et/receipt/${encodeURIComponent(ref)}`;
      } else if (provider === "cbe") {
        receiptUrl = `https://mbreciept.cbe.com.et/${encodeURIComponent(ref)}`;
      } else {
        return new Response(
          JSON.stringify({ verified: false, reason: "Direct lookup not configured for this provider." }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const upstream = await fetch(receiptUrl, { method: "GET" });
      if (!upstream.ok) {
        return new Response(
          JSON.stringify({
            verified: false,
            receiptUrl,
            reason: `Upstream returned HTTP ${upstream.status}`
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const html = await upstream.text();
      const confirmed = /completed|successful|paid/i.test(html);

      return new Response(
        JSON.stringify({
          verified: confirmed,
          receiptUrl,
          reason: confirmed ? "Receipt confirmed" : "Could not confirm completion text on page"
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    } catch (err) {
      return new Response(
        JSON.stringify({ verified: false, reason: "Could not reach verification endpoint" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
  }
};
