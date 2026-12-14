"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs"), os = require("os"), path = require("path");
const { createApp } = require("../server");
const { accountMatches } = require("../lib/verify");
const { parseTelebirr } = require("../lib/telebirr");

const json = (status, body) => ({ status, ok: status < 300, json: async () => body });
const GOOD = { success: true, verified: true, amount: 500, currency: "ETB", receiverAccount: "1****6171",
  reference: "FT26SAMPLE01", sourceUrl: "https://bank.example/r" };
const REPLIES = {
  FT26SAMPLE01: json(200, GOOD),
  NOPE: json(422, { success: false, error: "No such receipt." }),
  DOWN: json(503, { success: false }),
  GEO: json(502, { success: false, fallbackUrl: "https://bank.example/geo" }),
  QR: json(200, { success: true, verified: false, decodedOnly: true })
};

async function start(account) {
  const app = createApp({ dataDir: fs.mkdtempSync(path.join(os.tmpdir(), "rv-")), sessionSecret: "test",
    telebirrDirect: false, fetchImpl: async (_url, o) => REPLIES[JSON.parse(o.body).reference] });
  const server = app.listen(0);
  const call = async (url, body, headers = {}) => {
    const r = await fetch(`http://127.0.0.1:${server.address().port}${url}`, {
      method: body ? "POST" : "GET", headers: { "Content-Type": "application/json", ...headers },
      body: body && JSON.stringify(body) });
    return { status: r.status, ...(await r.json()) };
  };
  const { token } = await call("/api/auth/register", { businessName: "Shop", phone: "0911234567", pin: "1234" });
  const auth = { Authorization: "Bearer " + token };
  if (account) await call("/api/accounts", { bankId: "cbe", number: account }, auth);
  const verify = (reference, extra) => call("/api/verify", { bank: "cbe", reference, ...extra }, auth);
  return { server, call, auth, verify };
}

test("genuine receipt verifies once, then is flagged as reused", async () => {
  const s = await start("1000000006171");
  assert.equal((await s.verify("FT26SAMPLE01")).status, "verified");
  assert.equal((await s.verify("FT26SAMPLE01")).status, "already_used");
  s.server.close();
});

test("wrong receiver and short payment are caught", async () => {
  let s = await start("1000000009999");
  assert.equal((await s.verify("FT26SAMPLE01")).status, "wrong_receiver");
  s.server.close();
  s = await start("1000000006171");
  assert.equal((await s.verify("FT26SAMPLE01", { expectedAmount: 900 })).status, "wrong_amount");
  s.server.close();
});

test("fake, outage, geo-block and QR-only are never verified; outages are free", async () => {
  const s = await start();
  for (const [ref, status] of [["NOPE", "not_found"], ["DOWN", "unavailable"], ["GEO", "manual_check"], ["QR", "manual_check"]]) {
    const r = await s.verify(ref);
    assert.equal(r.status, status, ref);
    assert.equal(r.verified, false);
  }
  assert.equal((await s.call("/api/me", null, s.auth)).user.usage.used, 1);
  s.server.close();
});

test("API keys work and bad keys are rejected", async () => {
  const s = await start();
  const { apiKey } = await s.call("/api/keys", { name: "bot" }, s.auth);
  const body = { bank: "cbe", reference: "FT26SAMPLE01" };
  assert.equal((await s.call("/api/v1/verify", body, { "x-api-key": apiKey })).status, "verified");
  assert.equal((await s.call("/api/v1/verify", body, { "x-api-key": "nope" })).status, 401);
  s.server.close();
});

test("masked account matching", () => {
  assert.equal(accountMatches("1****6171", "1000000006171"), true);
  assert.equal(accountMatches("1****6171", "1000000009999"), false);
  assert.equal(accountMatches("2519****3764", "0911113764"), true);
  assert.equal(accountMatches(undefined, "1000000006171"), null);
});

test("Telebirr page parsing fails closed", () => {
  const page = status => `<h1>telebirr receipt</h1><table>
    <tr><td>transaction status</td><td>${status}</td></tr></table><table>
    <tr><td>Invoice No.</td><td>Payment date</td><td>Settled Amount</td></tr>
    <tr><td>DET0SAMPLE</td><td>07-06-2026 18:37:39</td><td>600 Birr</td></tr></table>`;
  assert.equal(parseTelebirr(page("Completed"), "DET0SAMPLE").verified, true);
  assert.equal(parseTelebirr(page("Failed"), "DET0SAMPLE").verified, false);
  assert.equal(parseTelebirr(page("Completed"), "DET0OTHER1").verified, false);
  assert.equal(parseTelebirr("<p>blocked</p>", "DET0SAMPLE"), null);
});
