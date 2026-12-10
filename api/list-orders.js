// GET /api/list-orders — shop only. Requires Authorization: Bearer <shop token>.
// Returns saved orders newest first, each with its line items.
const { configured, supabase, json, verifyToken, bearerToken } = require("./_lib");

module.exports = async (req, res) => {
  if (!verifyToken(bearerToken(req))) return json(res, 401, { error: "Shop sign-in required" });
  if (!configured()) return json(res, 503, { error: "Shop backend is not configured yet" });
  const sb = supabase();
  // Select the delivery/scheduled columns added by orders-delivery-migration.sql.
  // If the migration has not been applied yet, fall back to the old column set
  // so the board keeps working (orders just won't show delivery info).
  let orders, error;
  ({ data: orders, error } = await sb.from("orders")
    .select("id, code, customer_name, phone, order_type, order_note, status, total_cents, has_ask_items, created_at, started_at, ready_at, scheduled_at, delivery_address")
    .order("created_at", { ascending: false }).limit(100));
  if (error && /column/i.test(error.message || "")) {
    ({ data: orders, error } = await sb.from("orders")
      .select("id, code, customer_name, phone, order_type, order_note, status, total_cents, has_ask_items, created_at, started_at, ready_at")
      .order("created_at", { ascending: false }).limit(100));
  }
  if (error) return json(res, 500, { error: "Could not load orders" });
  const ids = orders.map((o) => o.id);
  let itemsByOrder = {};
  if (ids.length) {
    const { data: items, error: itemsErr } = await sb.from("order_items")
      .select("order_id, dish_id, dish_name, qty, price_cents, note")
      .in("order_id", ids).order("id", { ascending: true });
    if (itemsErr) return json(res, 500, { error: "Could not load order items" });
    for (const it of items) (itemsByOrder[it.order_id] = itemsByOrder[it.order_id] || []).push(it);
  }
  json(res, 200, { ok: true, orders: orders.map((o) => ({ ...o, items: itemsByOrder[o.id] || [] })) });
};
