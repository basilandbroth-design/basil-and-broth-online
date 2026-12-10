// POST /api/update-booking-status — shop only. Body: { bookingId, status }.
// Only the moves in ALLOWED_BOOKING_MOVES are accepted.
const { BOOKING_STATUSES, ALLOWED_BOOKING_MOVES, configured, supabase, json, readBody, verifyToken, bearerToken } = require("./_lib");

module.exports = async (req, res) => {
  if (req.method !== "POST") return json(res, 405, { error: "Method not allowed" });
  if (!verifyToken(bearerToken(req))) return json(res, 401, { error: "Shop sign-in required" });
  if (!configured()) return json(res, 503, { error: "Shop backend is not configured yet" });
  const body = await readBody(req);
  if (body === null) return json(res, 400, { error: "Invalid JSON" });
  const status = String(body.status || "");
  if (!BOOKING_STATUSES.includes(status)) return json(res, 400, { error: "Unknown status" });

  const sb = supabase();
  const { data: booking, error } = await sb.from("bookings").select("id, status").eq("id", Number(body.bookingId)).maybeSingle();
  if (error || !booking) return json(res, 404, { error: "Booking not found" });
  if (!ALLOWED_BOOKING_MOVES[booking.status].includes(status)) {
    return json(res, 400, { error: `Cannot move booking from ${booking.status} to ${status}` });
  }
  const { error: updErr } = await sb.from("bookings").update({ status }).eq("id", booking.id);
  if (updErr) return json(res, 500, { error: "Could not update booking" });
  json(res, 200, { ok: true });
};
