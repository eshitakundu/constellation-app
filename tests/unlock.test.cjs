const test = require("node:test");
const assert = require("node:assert/strict");
const load = () => import("../functions/api/unlock.js");
const env = { GUMROAD_PRODUCT_ID: "product-1" };
const KEY = "ABCD1234-ABCD1234-ABCD1234-ABCD1234";

async function unlock(t, body, upstream, settings = env) {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    calls.push({ url, body: Object.fromEntries(init.body) });
    if (upstream instanceof Error) throw upstream;
    return new Response(JSON.stringify(upstream.body), {
      status: upstream.status || 200,
    });
  });
  const { onRequestPost } = await load();
  const request = new Request("https://x.test/api/unlock", {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  const response = await onRequestPost({ request, env: settings });
  return { status: response.status, body: await response.json(), calls };
}
const sale = (extra) => ({
  body: { success: true, purchase: { refunded: false, ...extra } },
});

test("a paid key unlocks, and is checked against this product only", async (t) => {
  const result = await unlock(t, { key: ` ${KEY} ` }, sale());
  assert.deepEqual(result.body, { valid: true });
  assert.equal(result.calls[0].body.product_id, "product-1");
  assert.equal(result.calls[0].body.license_key, KEY);
});
test("refunded, charged back, and disputed sales do not unlock", async (t) => {
  for (const extra of [
    { refunded: true },
    { chargebacked: true },
    { disputed: true },
  ])
    assert.deepEqual((await unlock(t, { key: KEY }, sale(extra))).body, {
      valid: false,
    });
  const won = sale({ disputed: true, dispute_won: true });
  assert.deepEqual((await unlock(t, { key: KEY }, won)).body, { valid: true });
});
test("unknown and malformed keys are invalid; malformed ones are not forwarded", async (t) => {
  const unknown = await unlock(
    t,
    { key: KEY },
    { status: 404, body: { success: false } },
  );
  assert.deepEqual(unknown.body, { valid: false });
  for (const key of ["", "short", "a b c d e f g h", 42, null]) {
    const result = await unlock(t, { key }, sale());
    assert.deepEqual([result.body, result.calls.length], [{ valid: false }, 0]);
  }
  assert.equal((await unlock(t, "not json", sale())).status, 400);
});
test("an outage is reported as an outage, not as a bad key", async (t) => {
  assert.equal(
    (await unlock(t, { key: KEY }, { status: 500, body: {} })).status,
    502,
  );
  assert.equal(
    (await unlock(t, { key: KEY }, new Error("offline"))).status,
    502,
  );
  assert.equal((await unlock(t, { key: KEY }, sale(), {})).status, 503);
});
test("shop codes unlock without Gumroad, and other codes do not", async (t) => {
  const shop = { UNLOCK_CODES: "ETSY-8F3K-22QP, ETSY-OLD1-77AA" };
  const good = await unlock(t, { key: "etsy-8f3k-22qp" }, sale(), shop);
  assert.deepEqual([good.body, good.calls.length], [{ valid: true }, 0]);
  const bad = await unlock(t, { key: "ETSY-8F3K-0000" }, sale(), shop);
  assert.deepEqual([bad.body, bad.calls.length], [{ valid: false }, 0]);
  const both = await unlock(t, { key: KEY }, sale(), { ...shop, ...env });
  assert.deepEqual([both.body, both.calls.length], [{ valid: true }, 1]);
});
