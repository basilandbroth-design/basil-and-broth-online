// GET /api/booking-availability?date=YYYY-MM-DD — public (counts only, no
// personal data). Returns remaining seats per 30-min slot for that date,
// overlap-aware: 30 seats bookable online per slot (rest kept for walk-ins),
// 50 seats total, 90-min seating (Van 2026-12-11).
const { configured, supabase, json, SEAT_CAPACITY, BOOKING_CAPACITY, BOOKING_SLOTS, ACTIVE_BOOKING_STATUSES, remainingForSlot, totalRemainingForSlot } = require("./_lib");

module.exports = async (req, res) => {
  if (req.method !== "GET") return json(res, 405, { error: "Method not allowed" });
  const url = new URL(req.url, "http://localhost");
  const date = url.searchParams.get("date") || "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return json(res, 400, { error: "A valid date is required" });
  if (!configured()) return json(res, 503, { error: "Booking backend is not configured yet" });
  const sb = supabase();
  const { data, error } = await sb.from("bookings")
    .select("booking_time, guests")
    .eq("booking_date", date)
    .in("status", ACTIVE_BOOKING_STATUSES);
  if (error) return json(res, 500, { error: "Could not load availability" });
  const slots = {};
  for (const s of BOOKING_SLOTS) slots[s] = { remaining: remainingForSlot(data || [], s), totalRemaining: totalRemainingForSlot(data || [], s) };
  json(res, 200, { ok: true, date, capacity: BOOKING_CAPACITY, totalCapacity: SEAT_CAPACITY, slots });
};
