// GET /api/health — tells the frontend whether the Supabase backend is configured.
// No secrets are returned. When not configured, the frontend runs in demo mode
// (orders saved in the browser's localStorage only) so the site can be tested
// before Supabase env vars are set.
const { configured, json } = require("./_lib");

module.exports = async (req, res) => {
  json(res, 200, { ok: true, configured: configured() });
};
