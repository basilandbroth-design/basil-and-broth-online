// POST /api/place-order — customer places an order. No login needed.
// Validates every dish against the server menu and recomputes the total
// server-side, so a tampered browser price can never change what the shop sees.
// Body: { name, phone, orderType: "takeaway"|"dine-in", orderNote,
//         items: [{ dishId, qty, note }] }
const { MENU_BY_ID, configured, supabase, json, readBody, cleanStr } = require("./_lib");

module.exports = async (req, res) => {
  if (req.method !== "POST") return json(res, 405, { error: "Method not allowed" });
  const body = await readBody(req);
  if (body === null) return json(res, 400, { error: "Invalid JSON" });

  const name = cleanStr(body.name, 80);
  const phone = cleanStr(body.phone, 24);
  const orderType = body.orderType === "dine-in" ? "dine-in" : "takeaway";
  const orderNote = cleanStr(body.orderNote, 500);
  if (!name) return json(res, 400, { error: "Name is required" });
  if (phone.length < 6) return json(res, 400, { error: "Phone number is required" });
  if (!Array.isArray(body.items) || body.items.length === 0) {
    return json(res, 400, { error: "Cart is empty" });
  }

  let totalCents = 0;
  let hasAskItems = false;
  const items = [];
  for (const raw of body.items.slice(0, 30)) {
    const dish = MENU_BY_ID[raw && raw.dishId];
    if (!dish) return json(res, 400, { error: `Unknown dish: ${raw && raw.dishId}` });
    const qty = Math.max(1, Math.min(20, parseInt(raw.qty, 10) || 1));
    const note = cleanStr(raw.note, 300);
    if (dish.priceCents === null) hasAskItems = true;
    else totalCents += dish.priceCents * qty;
    items.push({ dish_id: dish.id, dish_name: dish.name, qty, price_cents: dish.priceCents, note });
  }

  if (!configured()) return json(res, 503, { error: "Ordering backend is not configured yet" });
  const sb = supabase();
  const { data: order, error } = await sb.from("orders").insert({
    customer_name: name, phone, order_type: orderType, order_note: orderNote,
    status: "new", total_cents: totalCents, has_ask_items: hasAskItems
  }).select("id, created_at").single();
  // TEMP DIAGNOSTIC (remove after fixing): surface the real Supabase error.
  if (error) { console.error("place-order insert error:", error); return json(res, 500, { error: "Could not save order", detail: error.message, code: error.code, hint: error.hint || null }); }

  const code = "BB-" + String(order.id).padStart(3, "0");
  const { error: codeErr } = await sb.from("orders").update({ code }).eq("id", order.id);
  if (codeErr) { console.error("place-order code error:", codeErr); return json(res, 500, { error: "Could not save order", detail: codeErr.message, code: codeErr.code }); }

  const { error: itemsErr } = await sb.from("order_items").insert(
    items.map((it) => ({ ...it, order_id: order.id }))
  );
  if (itemsErr) { console.error("place-order items error:", itemsErr); return json(res, 500, { error: "Could not save order items", detail: itemsErr.message, code: itemsErr.code }); }

  json(res, 200, { ok: true, code, totalCents, hasAskItems, createdAt: order.created_at });
};
