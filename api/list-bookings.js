// GET /api/list-bookings — shop only. Requires Authorization: Bearer <shop token>.
// Returns saved table bookings, soonest first.
const { configured, supabase, json, verifyToken, bearerToken } = require("./_lib");

module.exports = async (req, res) => {
  if (!verifyToken(bearerToken(req))) return json(res, 401, { error: "Shop sign-in required" });
  if (!configured()) return json(res, 503, { error: "Shop backend is not configured yet" });
  const sb = supabase();
  const { data: bookings, error } = await sb.from("bookings")
    .select("id, code, first_name, last_name, phone, email, booking_date, booking_time, guests, seating, occasion, special_request, sms_updates, status, created_at")
    .order("booking_date", { ascending: true })
    .order("booking_time", { ascending: true })
    .limit(200);
  if (error) return json(res, 500, { error: "Could not load bookings — run supabase/bookings-migration.sql in Supabase first" });
  json(res, 200, { ok: true, bookings: bookings || [] });
};
