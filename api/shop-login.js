// POST /api/shop-login — shop PIN sign-in. Body: { pin }.
// Returns a 12h session token on success. Wrong PIN is rejected generically.
const { configured, json, readBody, checkPin, issueToken } = require("./_lib");

module.exports = async (req, res) => {
  if (req.method !== "POST") return json(res, 405, { error: "Method not allowed" });
  if (!configured()) return json(res, 503, { error: "Shop backend is not configured yet" });
  const body = await readBody(req);
  if (body === null) return json(res, 400, { error: "Invalid JSON" });
  const ok = await checkPin(String(body.pin || ""));
  if (!ok) return json(res, 401, { error: "Incorrect PIN" });
  json(res, 200, { ok: true, token: issueToken() });
};
