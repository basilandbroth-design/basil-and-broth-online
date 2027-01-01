// POST /api/place-order — customer places an order. No login needed.
// Validates every dish against the server menu and recomputes the total
// server-side, so a tampered browser price can never change what the shop sees.
// Body: { name, phone, orderType: "takeaway"|"dine-in"|"delivery",
//         orderNote, deliveryAddress, scheduledAt (ISO string or null),
//         items: [{ dishId, qty, note, choices: [{ groupId, option }] }] }
// scheduledAt: null = ASAP. When set, it is the pickup/delivery time the
// customer picked (30-min grid). Delivery address is required for delivery.
// Choice options are validated against the server menu and their price deltas
// are applied server-side; the choice is stored at the front of the item note
// so the kitchen sees it.
const { MENU_BY_ID, configured, supabase, json, readBody, cleanStr, normalizeAuMobile, AU_MOBILE_ERROR } = require("./_lib");
const { notifyNewOrder } = require("./_notify");

function choiceDelta(dish, choices) {
  // Returns { delta, label } or throws on an invalid choice.
  if (!dish.choices || !dish.choices.length) {
    if (choices && choices.length) throw new Error(`Dish ${dish.name} has no choices`);
    return { delta: 0, label: "" };
  }
  if (!Array.isArray(choices)) throw new Error(`Please choose an option for ${dish.name}`);
  let delta = 0;
  const labels = [];
  for (const group of dish.choices) {
    const picked = choices.find((c) => c && c.groupId === group.id);
    if (!picked) {
      if (group.required) throw new Error(`Please choose ${group.label} for ${dish.name}`);
      continue;
    }
    const opt = group.options.find((o) => o.label === picked.option);
    if (!opt) throw new Error(`Invalid option for ${dish.name}`);
    delta += opt.delta || 0;
    labels.push(opt.label);
  }
  return { delta, label: labels.join(" · ") };
}

module.exports = async (req, res) => {
  if (req.method !== "POST") return json(res, 405, { error: "Method not allowed" });
  const body = await readBody(req);
  if (body === null) return json(res, 400, { error: "Invalid JSON" });
  const phone = normalizeAuMobile(body.phone);
  if (!phone) return json(res, 400, { error: AU_MOBILE_ERROR });
  // Van 2026-12-25: Soft Opening Soon, locked until Van says open.
  if (true) return json(res, 503, { error: "Soft Opening 6–8 January 2027 — 30% OFF! Online ordering isn't open just yet." });


  const name = cleanStr(body.name, 80);
  const orderType = ["takeaway", "dine-in", "delivery"].includes(body.orderType) ? body.orderType : "takeaway";
  const orderNote = cleanStr(body.orderNote, 500);
  const deliveryAddress = cleanStr(body.deliveryAddress, 200);
  let scheduledAt = null;
  if (body.scheduledAt) {
    const t = new Date(body.scheduledAt);
    if (isNaN(t.getTime())) return json(res, 400, { error: "Invalid scheduled time" });
    if (t.getTime() < Date.now() - 5 * 60 * 1000) return json(res, 400, { error: "Scheduled time cannot be in the past" });
    scheduledAt = t.toISOString();
  }
  if (!name) return json(res, 400, { error: "Name is required" });
  if (orderType === "delivery" && !deliveryAddress) {
    return json(res, 400, { error: "Delivery address is required" });
  }
  if (!Array.isArray(body.items) || body.items.length === 0) {
    return json(res, 400, { error: "Cart is empty" });
  }

  let totalCents = 0;
  let hasAskItems = false;
  const items = [];
  for (const raw of body.items.slice(0, 30)) {
    if (["sinh-to-bo", "vai-dau", "xoai-dua"].includes(raw && raw.dishId)) return json(res, 400, { error: "Sorry, smoothies are not available yet. We apologise for the inconvenience." });
    const dish = MENU_BY_ID[raw && raw.dishId];
    if (!dish) return json(res, 400, { error: `Unknown dish: ${raw && raw.dishId}` });
    if (dish.unavailable) return json(res, 400, { error: `Sorry, ${dish.name} is not available yet.` });
    const qty = Math.max(1, Math.min(20, parseInt(raw.qty, 10) || 1));
    let delta = 0, choiceLabel = "";
    try { ({ delta, label: choiceLabel } = choiceDelta(dish, raw.choices || [])); }
    catch (e) { return json(res, 400, { error: e.message }); }
    const note = cleanStr(raw.note, 300);
    const unitPrice = dish.priceCents === null ? null : dish.priceCents + delta;
    if (dish.priceCents === null) hasAskItems = true;
    else totalCents += unitPrice * qty;
    // Choice goes first in the note so the kitchen sees it on the board.
    const fullNote = [choiceLabel ? "Choice: " + choiceLabel : "", note].filter(Boolean).join(" — ");
    items.push({ dish_id: dish.id, dish_name: dish.name, qty, price_cents: unitPrice, note: fullNote });
  }

  if (!configured()) return json(res, 503, { error: "Ordering backend is not configured yet" });
  const sb = supabase();
  // Build the insert so plain takeaway/dine-in orders still save if the
  // delivery migration has not been applied yet; delivery/scheduled orders
  // need the new columns and fail with a clear message instead.
  const orderRow = {
    customer_name: name, phone, order_type: orderType, order_note: orderNote,
    status: "new", total_cents: totalCents, has_ask_items: hasAskItems
  };
  if (orderType === "delivery") orderRow.delivery_address = deliveryAddress;
  if (scheduledAt) orderRow.scheduled_at = scheduledAt;
  let order;
  let { data, error } = await sb.from("orders").insert(orderRow).select("id, created_at").single();
  if (error && /column|check constraint|orders_order_type_check/i.test(error.message || "")) {
    if (orderType === "delivery" || scheduledAt) {
      return json(res, 503, { error: "Delivery / scheduled ordering is not set up yet — run supabase/orders-delivery-migration.sql in Supabase first" });
    }
    // Plain order that still failed on a column error: retry with base fields only.
    ({ data, error } = await sb.from("orders").insert({
      customer_name: name, phone, order_type: orderType, order_note: orderNote,
      status: "new", total_cents: totalCents, has_ask_items: hasAskItems
    }).select("id, created_at").single());
  }
  if (error || !data) return json(res, 500, { error: "Could not save order" });
  order = data;

  const code = "BB-" + String(order.id).padStart(3, "0");
  const { error: codeErr } = await sb.from("orders").update({ code }).eq("id", order.id);
  if (codeErr) return json(res, 500, { error: "Could not save order" });

  const { error: itemsErr } = await sb.from("order_items").insert(
    items.map((it) => ({ ...it, order_id: order.id }))
  );
  if (itemsErr) return json(res, 500, { error: "Could not save order items" });

  // Email the shop (Van 2027-01-01). Never fail the order if email is
  // unconfigured or down — notifyNewOrder no-ops / swallows errors.
  await notifyNewOrder({ code, name, phone, orderType, orderNote, deliveryAddress, scheduledAt, totalCents, hasAskItems, items });

  json(res, 200, { ok: true, code, totalCents, hasAskItems, createdAt: order.created_at, orderType, scheduledAt, deliveryAddress: orderType === "delivery" ? deliveryAddress : undefined });
};
