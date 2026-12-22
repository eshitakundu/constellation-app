/* Cloudflare Pages Function: POST /api/unlock { key } -> { valid }
   Accepts a code from UNLOCK_CODES (comma separated, for shops such as Etsy),
   or a licence key that Gumroad confirms for GUMROAD_PRODUCT_ID. */
const reply = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });

export async function onRequestPost({ request, env }) {
  const codes = (env.UNLOCK_CODES || "")
    .split(",")
    .map((code) => code.trim().toUpperCase())
    .filter(Boolean);
  if (!env.GUMROAD_PRODUCT_ID && !codes.length)
    return reply({ error: "not_configured" }, 503);
  let key;
  try {
    key = (await request.json()).key;
  } catch {
    return reply({ error: "bad_request" }, 400);
  }
  if (typeof key !== "string" || !/^[\w-]{8,100}$/.test(key.trim()))
    return reply({ valid: false });
  if (codes.includes(key.trim().toUpperCase())) return reply({ valid: true });
  if (!env.GUMROAD_PRODUCT_ID) return reply({ valid: false });
  try {
    const response = await fetch("https://api.gumroad.com/v2/licenses/verify", {
      method: "POST",
      body: new URLSearchParams({
        product_id: env.GUMROAD_PRODUCT_ID,
        license_key: key.trim(),
        increment_uses_count: "false",
      }),
      signal: AbortSignal.timeout(8000),
    });
    // Gumroad answers 404 for an unknown key. Anything else is an outage,
    // which must not be reported to a paying customer as a bad key.
    if (response.status === 404) return reply({ valid: false });
    if (!response.ok) return reply({ error: "unavailable" }, 502);
    const { success, purchase } = await response.json();
    const reversed =
      purchase?.refunded ||
      purchase?.chargebacked ||
      (purchase?.disputed && !purchase?.dispute_won);
    return reply({ valid: Boolean(success && purchase && !reversed) });
  } catch {
    return reply({ error: "unavailable" }, 502);
  }
}
