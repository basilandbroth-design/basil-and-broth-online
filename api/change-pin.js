// POST /api/change-pin — shop only. Body: { currentPin, newPin }.
// Stores sha256(newPin + secret) in shop_settings; all other shop sessions
// are invalidated client-side by signing out after a change (the token is
// stateless, so the frontend clears it and asks for the new PIN).
const { configured, supabase, json, readBody, checkPin, pinHash, verifyToken, bearerToken } = require("./_lib");

module.exports = async (req, res) => {
  if (req.method !== "POST") return json(res, 405, { error: "Method not allowed" });
  if (!verifyToken(bearerToken(req))) return json(res, 401, { error: "Shop sign-in required" });
  if (!configured()) return json(res, 503, { error: "Shop backend is not configured yet" });
  const body = await readBody(req);
  if (body === null) return json(res, 400, { error: "Invalid JSON" });
  const newPin = String(body.newPin || "").trim();
  if (!/^\d{4,8}$/.test(newPin)) return json(res, 400, { error: "New PIN must be 4–8 digits" });
  if (!(await checkPin(String(body.currentPin || "")))) return json(res, 401, { error: "Current PIN is incorrect" });
  const sb = supabase();
  const { error } = await sb.from("shop_settings").upsert({ id: 1, pin_hash: pinHash(newPin), updated_at: new Date().toISOString() });
  if (error) return json(res, 500, { error: "Could not change PIN" });
  json(res, 200, { ok: true });
};
