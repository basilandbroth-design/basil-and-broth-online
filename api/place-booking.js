// POST /api/place-booking — customer books a table. No login, no card.
// OpenTable-style flow, self-hosted: date + 30-min time grid + guests, then
// name/phone/email. The table is held while the customer confirms (the hold
// itself is not enforced server-side in v1 — the booking is saved as "new"
// and staff confirm it on the Front board).
// Capacity (Van 2026-12-11): 50 seats total, 90-min seating, overlap-aware —
// a slot that is full is rejected here, not just hidden in the widget.
// No outdoor seating — every booking is standard.
// Parties over 6 are saved as "new" like any booking; the customer is told
// our team will call to confirm, and the Front board flags them.
// Body: { firstName, lastName, phone, email, date: "YYYY-MM-DD",
//         time: "HH:MM", guests: 1-12, occasion, specialRequest, smsUpdates }
const { configured, supabase, json, readBody, cleanStr, normalizeAuMobile, AU_MOBILE_ERROR, remainingForSlot, ACTIVE_BOOKING_STATUSES } = require("./_lib");
const { notifyNewBooking } = require("./_notify");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

module.exports = async (req, res) => {
  if (req.method !== "POST") return json(res, 405, { error: "Method not allowed" });
  const body = await readBody(req);
  if (body === null) return json(res, 400, { error: "Invalid JSON" });
  // Van 2027-01-01: bookings open for dates from soft opening 2027-01-06.
  // Ordering stays locked separately in place-order.js.


  const firstName = cleanStr(body.firstName, 60);
  const lastName = cleanStr(body.lastName, 40);
  const phone = normalizeAuMobile(body.phone);
  const email = cleanStr(body.email, 120);
  const date = cleanStr(body.date, 10);
  const time = cleanStr(body.time, 5);
  const guests = Math.max(1, Math.min(12, parseInt(body.guests, 10) || 0));
  const seating = "standard"; // Van 2026-12-11: no outdoor seating
  const occasion = cleanStr(body.occasion, 40);
  const specialRequest = cleanStr(body.specialRequest, 500);
  const smsUpdates = body.smsUpdates === true;

  if (!firstName) return json(res, 400, { error: "Name is required" });
  if (!phone) return json(res, 400, { error: AU_MOBILE_ERROR });
  if (email && !EMAIL_RE.test(email)) return json(res, 400, { error: "Please enter a valid email, or leave it blank" });
  if (!DATE_RE.test(date) || isNaN(new Date(date + "T00:00:00").getTime())) {
    return json(res, 400, { error: "A valid date is required" });
  }
  if (!TIME_RE.test(time)) return json(res, 400, { error: "A valid time is required" });
  // Time must be on the 30-min grid inside opening hours (Van 2026-12-11):
  // lunch 11:00-14:30, dinner 17:00-21:00 (last slot 30 min before close).
  const [hh, mm] = time.split(":").map(Number);
  const mins = hh * 60 + mm;
  const inLunch = mins >= 11 * 60 && mins <= 14 * 60 + 30;
  const inDinner = mins >= 17 * 60 && mins <= 21 * 60;
  if (mm % 30 !== 0 || !(inLunch || inDinner)) {
    return json(res, 400, { error: "Please pick a time between 11:00am–2:30pm or 5:00–9:00pm" });
  }
  if (!guests) return json(res, 400, { error: "Party size is required (1-12)" });
  // No bookings in the past.
  const today = new Date();
  const todayStr = today.getFullYear() + "-" + String(today.getMonth() + 1).padStart(2, "0") + "-" + String(today.getDate()).padStart(2, "0");
  if (date < "2027-01-06") return json(res, 400, { error: "Bookings open from our Soft Opening on 6 January 2027 — please pick 6 January or later." });
  if (date < todayStr) return json(res, 400, { error: "Booking date cannot be in the past" });
  if (date === todayStr && mins <= today.getHours() * 60 + today.getMinutes()) {
    return json(res, 400, { error: "That time has already passed today" });
  }

  if (!configured()) return json(res, 503, { error: "Booking backend is not configured yet — run supabase/bookings-migration.sql and set the Supabase env vars" });
  const sb = supabase();
  // Capacity: 30 online-booking seats of 50 total (rest kept for walk-ins),
  // 90-min seating, overlap-aware. Reject a slot that cannot fit this party
  // — the widget hides full slots, but the server is the real guard (a
  // customer could otherwise book a full slot).
  const { data: sameDay, error: capErr } = await sb.from("bookings")
    .select("booking_time, guests")
    .eq("booking_date", date)
    .in("status", ACTIVE_BOOKING_STATUSES);
  if (capErr) return json(res, 500, { error: "Could not check availability — please try again" });
  const remaining = remainingForSlot(sameDay || [], time);
  if (remaining < guests) {
    const [th, tm] = time.split(":").map(Number);
    const t12 = ((th + 11) % 12 + 1) + ":" + String(tm).padStart(2, "0") + (th < 12 ? "am" : "pm");
    return json(res, 400, { error: remaining <= 0
      ? `Sorry, ${t12} is fully booked — please pick another time`
      : `Sorry, only ${remaining} seat${remaining === 1 ? "" : "s"} left at ${t12} for a party of ${guests} — please pick another time` });
  }
  const { data: booking, error } = await sb.from("bookings").insert({
    first_name: firstName, last_name: lastName, phone, email,
    booking_date: date, booking_time: time + ":00", guests, seating,
    occasion, special_request: specialRequest, sms_updates: smsUpdates,
    status: "new"
  }).select("id").single();
  if (error) return json(res, 500, { error: "Could not save booking — run supabase/bookings-migration.sql in Supabase first" });

  const code = "BK-" + String(booking.id).padStart(3, "0");
  const { error: codeErr } = await sb.from("bookings").update({ code }).eq("id", booking.id);
  if (codeErr) return json(res, 500, { error: "Could not save booking" });

  // Email the shop (Van 2027-01-01). Never fail the booking if email is
  // unconfigured or down — notifyNewBooking no-ops / swallows errors.
  await notifyNewBooking({ code, date, time, guests, firstName, lastName, phone, email, occasion, specialRequest });

  json(res, 200, { ok: true, code, date, time, guests, seating });
};
