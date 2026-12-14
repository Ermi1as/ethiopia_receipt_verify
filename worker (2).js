// Cloudflare Worker: lets your GitHub Pages site reach the verification service.
const ALLOWED_ORIGIN = "https://ermi1as.github.io";

export default {
  async fetch(request) {
    const cors = {
      "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Content-Type": "application/json"
    };
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method === "GET") return new Response("Receipt worker is running");
    const reply = (status, error) => new Response(JSON.stringify({ success: false, error }), { status, headers: cors });
    if (request.headers.get("Origin") !== ALLOWED_ORIGIN) return reply(403, "Not allowed.");
    if (request.method !== "POST") return reply(405, "Use POST.");
    try {
      const r = await fetch("https://cheki.et/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: await request.text()
      });
      return new Response(await r.text(), { status: r.status, headers: cors });
    } catch {
      return reply(503, "Verification service unreachable. Try again.");
    }
  }
};
