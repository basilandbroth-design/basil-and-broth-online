// POST /api/update-order-status — shop only. Body: { orderId, status }.
// Stamps started_at on move to Preparing and ready_at on move to Ready.
// Only the moves in ALLOWED_MOVES are accepted.
const { STATUSES, ALLOWED_MOVES, configured, supabase, json, readBody, verifyToken, bearerToken } = require("./_lib");

module.exports = async (req, res) => {
  if (req.method !== "POST") return json(res, 405, { error: "Method not allowed" });
  if (!verifyToken(bearerToken(req))) return json(res, 401, { error: "Shop sign-in required" });
  if (!configured()) return json(res, 503, { error: "Shop backend is not configured yet" });
  const body = await readBody(req);
  if (body === null) return json(res, 400, { error: "Invalid JSON" });
  const status = String(body.status || "");
  if (!STATUSES.includes(status)) return json(res, 400, { error: "Unknown status" });

  const sb = supabase();
  const { data: order, error } = await sb.from("orders").select("id, status").eq("id", Number(body.orderId)).maybeSingle();
  if (error || !order) return json(res, 404, { error: "Order not found" });
  if (!ALLOWED_MOVES[order.status].includes(status)) {
    return json(res, 400, { error: `Cannot move order from ${order.status} to ${status}` });
  }
  const patch = { status };
  const now = new Date().toISOString();
  if (status === "preparing" && !order.started_at) patch.started_at = now;
  if (status === "ready") patch.ready_at = now;
  const { error: updErr } = await sb.from("orders").update(patch).eq("id", order.id);
  if (updErr) return json(res, 500, { error: "Could not update order" });
  json(res, 200, { ok: true });
};
