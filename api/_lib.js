// Shared server helpers for the Basil and Broth API routes (Vercel, Node 20).
// Menu here is the PRICE AUTHORITY — it must match public/menu.js exactly.
// The browser copy is display-only; totals are recomputed here on every order.
const crypto = require("crypto");

const MENU = [
  { id: "pho-bo-tai", name: "Rare Beef Phở", priceCents: 1980 },
  { id: "pho-bo-dac-biet", name: "Special Beef Phở", priceCents: 2080 },
  { id: "goi-cuon", name: "Fresh Rice Paper Rolls", priceCents: 980 },
  { id: "cha-gio", name: "Crispy Net Spring Rolls", priceCents: 1180 },
  { id: "bun-thit-nuong-cha-gio", name: "Vermicelli with Grilled Pork & Spring Rolls", priceCents: 2080 },
  { id: "bun-ga-nuong", name: "Vermicelli with Grilled Chicken", priceCents: 2080 },
  { id: "bun-suon-nuong", name: "Vermicelli with Grilled Pork Chop", priceCents: 1980 },
  { id: "bun-ga-suon", name: "Vermicelli with Grilled Chicken & Pork Chop", priceCents: null },
  { id: "com-chien-bo", name: "Beef Fried Rice", priceCents: 2080 },
  { id: "com-chien-tom", name: "Prawn Fried Rice", priceCents: 2280 },
  { id: "bo-luc-lac", name: "Shaking Beef", priceCents: 2280 },
  { id: "pho-ga", name: "Chicken Phở", priceCents: 1980 },
  { id: "pho-chay", name: "Vegetarian Phở", priceCents: 1600 },
  { id: "com-suon", name: "Grilled Pork Chop Rice", priceCents: 1980 },
  { id: "banh-mi-thit", name: "Pork Banh Mi", priceCents: 1200 }
];
const MENU_BY_ID = Object.fromEntries(MENU.map((d) => [d.id, d]));

const STATUSES = ["new", "preparing", "ready", "done", "cancelled"];
// Allowed status moves (shop only). Kitchen: new->preparing, preparing->ready.
// Front: ready->done. Cancel/reopen handled in update-order-status.
const ALLOWED_MOVES = {
  new: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["done", "cancelled"],
  done: [],
  cancelled: ["new"]
};

function configured() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function supabase() {
  // Lazy-require so `node --check` and health checks work without the dep installed.
  const { createClient } = require("@supabase/supabase-js");
  return createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { return null; }
}

function cleanStr(v, max) {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

// --- Shop PIN + session tokens (stateless HMAC, 12h) ---
function pinHash(pin) {
  return crypto.createHash("sha256").update(String(pin) + "::" + (process.env.SHOP_SESSION_SECRET || "change-me")).digest("hex");
}

async function checkPin(pin) {
  const sb = supabase();
  const { data } = await sb.from("shop_settings").select("pin_hash").eq("id", 1).maybeSingle();
  if (data && data.pin_hash) {
    return pinHash(pin) === data.pin_hash;
  }
  // No changed PIN stored yet: fall back to the env PIN (default 2580).
  const expected = process.env.SHOP_PIN || "2580";
  const a = Buffer.from(String(pin));
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function issueToken() {
  const exp = Date.now() + 12 * 60 * 60 * 1000;
  const payload = `shop:${exp}`;
  const sig = crypto.createHmac("sha256", process.env.SHOP_SESSION_SECRET || "change-me").update(payload).digest("hex");
  return Buffer.from(`${payload}.${sig}`).toString("base64url");
}

function verifyToken(token) {
  try {
    const decoded = Buffer.from(String(token), "base64url").toString("utf8");
    const [payload, sig] = decoded.split(".");
    if (!payload || !sig || !payload.startsWith("shop:")) return false;
    const exp = Number(payload.slice(5));
    if (!exp || exp < Date.now()) return false;
    const want = crypto.createHmac("sha256", process.env.SHOP_SESSION_SECRET || "change-me").update(payload).digest("hex");
    const a = Buffer.from(sig);
    const b = Buffer.from(want);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch { return false; }
}

function bearerToken(req) {
  const h = req.headers.authorization || "";
  return h.startsWith("Bearer ") ? h.slice(7) : "";
}

module.exports = { MENU, MENU_BY_ID, STATUSES, ALLOWED_MOVES, configured, supabase, json, readBody, cleanStr, pinHash, checkPin, issueToken, verifyToken, bearerToken };
