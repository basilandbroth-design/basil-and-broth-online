// Booking + order notification emails to the shop (Van 2027-01-01).
// Uses Resend's HTTP API — no extra dependency (Node 20 fetch).
// Activation (Vercel -> Project -> Settings -> Environment Variables):
//   RESEND_API_KEY      required. Free key from https://resend.com
//   BOOKING_NOTIFY_EMAIL optional, defaults to basilandbroth@gmail.com
//   BOOKING_FROM_EMAIL   optional, defaults to onboarding@resend.dev
//     NOTE: onboarding@resend.dev only delivers to the Resend account
//     owner's own inbox. To reliably reach basilandbroth@gmail.com,
//     verify the basilandbroth.com.au domain in Resend (add the DNS
//     records it shows) and set BOOKING_FROM_EMAIL to e.g.
//     "Basil and Broth <bookings@basilandbroth.com.au>".
// If RESEND_API_KEY is not set this is a graceful no-op: the booking is
// still saved and the customer still gets their confirmation code.
async function sendEmail(kind, code, subject, text, replyTo) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.log(`[${kind}] RESEND_API_KEY not set — skipping notification email for`, code);
    return { sent: false, reason: "not-configured" };
  }
  const to = process.env.BOOKING_NOTIFY_EMAIL || "basilandbroth@gmail.com";
  const from = process.env.BOOKING_FROM_EMAIL || "Basil and Broth <onboarding@resend.dev>";
  try {
    const payload = { from, to: [to], subject, text };
    if (replyTo) payload.reply_to = replyTo;
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!r.ok) {
      console.error(`[${kind}] Resend error`, r.status, await r.text().catch(() => ""));
      return { sent: false, reason: "resend-" + r.status };
    }
    return { sent: true };
  } catch (e) {
    console.error(`[${kind}] notification failed`, e && e.message);
    return { sent: false, reason: "fetch-failed" };
  }
}

async function notifyNewBooking(b) {
  const name = [b.firstName, b.lastName].filter(Boolean).join(" ");
  const lines = [
    `New table booking ${b.code} at Basil and Broth.`,
    "",
    `Date: ${b.date}`,
    `Time: ${b.time}`,
    `Guests: ${b.guests}`,
    `Name: ${name}`,
    `Phone: ${b.phone}`,
    `Email: ${b.email}`,
  ];
  if (b.occasion) lines.push(`Occasion: ${b.occasion}`);
  if (b.specialRequest) lines.push(`Special request: ${b.specialRequest}`);
  if (b.guests > 6) lines.push("", "Party over 6 — please call the guest to confirm.");
  lines.push("", "Confirm or manage it on the Front board (Staff only).");
  return sendEmail("booking", b.code,
    `New booking ${b.code} — ${b.date} ${b.time}, ${b.guests} guests (${name})`,
    lines.join("\n"), b.email);
}

function money(cents) {
  return cents === null || cents === undefined ? "ask" : "$" + (cents / 100).toFixed(2);
}

async function notifyNewOrder(o) {
  // o: { code, name, phone, orderType, orderNote, deliveryAddress,
  //      scheduledAt, totalCents, hasAskItems,
  //      items: [{ dish_name, qty, price_cents, note }] }
  const when = o.scheduledAt
    ? new Date(o.scheduledAt).toLocaleString("en-AU", { timeZone: "Australia/Sydney", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })
    : "ASAP";
  const typeLabel = { takeaway: "Takeaway pickup", "dine-in": "Dine-in", delivery: "Delivery" }[o.orderType] || o.orderType;
  const lines = [
    `New order ${o.code} at Basil and Broth.`,
    "",
    `Type: ${typeLabel}`,
    `${o.orderType === "delivery" ? "Delivery" : "Pickup"} time: ${when}`,
    `Name: ${o.name}`,
    `Phone: ${o.phone}`,
  ];
  if (o.orderType === "delivery" && o.deliveryAddress) lines.push(`Delivery address: ${o.deliveryAddress}`);
  lines.push("", "Items:");
  for (const it of o.items || []) {
    const lineTotal = it.price_cents === null ? "ask" : money(it.price_cents * it.qty);
    lines.push(`- ${it.qty} x ${it.dish_name} — ${lineTotal}${it.note ? " (" + it.note + ")" : ""}`);
  }
  lines.push("", `Total: ${money(o.totalCents)}${o.hasAskItems ? " + ask-price items" : ""}`);
  if (o.orderNote) lines.push(`Order note: ${o.orderNote}`);
  lines.push("", "See it on the Kitchen / Front board (Staff only).");
  return sendEmail("order", o.code,
    `New order ${o.code} — ${typeLabel}, ${when}, ${money(o.totalCents)} (${o.name})`,
    lines.join("\n"), null);
}

module.exports = { notifyNewBooking, notifyNewOrder };
