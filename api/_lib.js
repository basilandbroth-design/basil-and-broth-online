// Shared server helpers for the Basil and Broth API routes (Vercel, Node 20).
// Menu here is the PRICE AUTHORITY — it must match public/menu.js exactly.
// The browser copy is display-only; totals are recomputed here on every order.
const crypto = require("crypto");

const MENU = [
  { id: "pho-bo-tai", name: "Premium Wagyu Pho", priceCents: 2080, choices: [{ id: "beef-doneness", label: "Beef", required: false, options: [{ label: "Rare beef", delta: 0 }, { label: "Well-done beef", delta: 0 }] }, { id: "greens", label: "Greens", required: false, options: [{ label: "With greens", delta: 0 }, { label: "No greens", delta: 0 }] }] },
  { id: "pho-bo-dac-biet", name: "Special Beef Phở", priceCents: 2180, choices: [{ id: "beef-doneness", label: "Beef", required: false, options: [{ label: "Rare beef", delta: 0 }, { label: "Well-done beef", delta: 0 }] }, { id: "greens", label: "Greens", required: false, options: [{ label: "With greens", delta: 0 }, { label: "No greens", delta: 0 }] }] },
  { id: "pho-ga", name: "Chicken Phở", priceCents: 1980, choices: [{ id: "broth", label: "Broth", required: true, options: [{ label: "Chicken broth", delta: 0 }, { label: "Beef broth", delta: 0 }] }, { id: "greens", label: "Greens", required: false, options: [{ label: "With greens", delta: 0 }, { label: "No greens", delta: 0 }] }] },
  { id: "pho-nam", name: "Beef Brisket Phở", priceCents: 1980, choices: [{ id: "greens", label: "Greens", required: false, options: [{ label: "With greens", delta: 0 }, { label: "No greens", delta: 0 }] }] },
  { id: "pho-bo-vien", name: "Beef Balls Phở", priceCents: 1980, choices: [{ id: "greens", label: "Greens", required: false, options: [{ label: "With greens", delta: 0 }, { label: "No greens", delta: 0 }] }] },
  { id: "pho-tai-lan", name: "Hanoi Stir-Fried Beef Phở", priceCents: 2080, choices: [{ id: "greens", label: "Greens", required: false, options: [{ label: "With greens", delta: 0 }, { label: "No greens", delta: 0 }] }] },
  { id: "goi-cuon", name: "Fresh Rice Paper Rolls", priceCents: 980,
    choices: [{ id: "filling", label: "Filling", required: true, options: [{ label: "Prawn", delta: 0 }, { label: "Prawn and Pork", delta: 0 }, { label: "Tofu", delta: 0 }] }] },
  { id: "cha-gio", name: "Meat Spring Rolls (4pcs)", priceCents: 1180 },
  { id: "net-seafood-rolls", name: "Net Seafood Rolls (6pcs)", priceCents: 1380 },
  { id: "crispy-wings", name: "Crispy Chicken Wings (6pcs)", priceCents: 1380 },
  { id: "wontons", name: "Deep Fried Wontons (6pcs)", priceCents: 1380 },
  { id: "bun-thit-nuong-cha-gio", name: "Vermicelli with Grilled Pork & Spring Rolls", priceCents: 2080 },
  { id: "bun-suon-nuong", name: "Vermicelli with Grilled Pork Chop", priceCents: 1980 },
  { id: "bun-crispy-chicken", name: "Crispy Skin Chicken Vermicelli", priceCents: 1980 },
  { id: "com-chien", name: "Combination Fried Rice", priceCents: 2080,
    choices: [{ id: "style", label: "Fried rice style", required: true, options: [{ label: "Combination", delta: 0 }, { label: "Wagyu", delta: 200 }, { label: "Chicken", delta: 0 }, { label: "Seafood", delta: 200 }, { label: "Vegetarian", delta: -130 }] }, { id: "fried-egg", label: "Fried egg", required: false, options: [{ label: "No fried egg", delta: 0 }, { label: "With fried egg", delta: 300 }] }] },
  { id: "bo-luc-lac", name: "Wok Pepper Cubed Wagyu", priceCents: 2980 },
  { id: "com-suon", name: "Grilled Pork Chop Rice", priceCents: 1980, choices: [{ id: "fried-egg", label: "Fried egg", required: false, options: [{ label: "No fried egg", delta: 0 }, { label: "With fried egg", delta: 300 }] }] },
  { id: "com-ga-da-gion", name: "Crispy Skin Chicken with Tomato Rice", priceCents: 1980, choices: [{ id: "fried-egg", label: "Fried egg", required: false, options: [{ label: "No fried egg", delta: 0 }, { label: "With fried egg", delta: 300 }] }] },
  { id: "com-bo-luc-lac", name: "Wok Pepper Cubed Wagyu with Tomato Rice", priceCents: 2380, choices: [{ id: "fried-egg", label: "Fried egg", required: false, options: [{ label: "No fried egg", delta: 0 }, { label: "With fried egg", delta: 300 }] }] },
  { id: "com-bo-xa-ot", name: "Lemongrass Chilli Chicken or Wagyu", priceCents: 2080,
    choices: [{ id: "protein", label: "Chicken or Wagyu", required: true, options: [{ label: "Chicken", delta: 0 }, { label: "Wagyu", delta: 200 }] }, { id: "fried-egg", label: "Fried egg", required: false, options: [{ label: "No fried egg", delta: 0 }, { label: "With fried egg", delta: 300 }] }] },
  { id: "ga-xao-la-que", name: "Chilli Basil Stir-Fry (Wagyu or Chicken)", priceCents: 2080,
    choices: [{ id: "protein", label: "Wagyu or chicken", required: true, options: [{ label: "Chicken", delta: 0 }, { label: "Wagyu", delta: 200 }] }] },
  { id: "mongolian-beef", name: "Mongolian Wagyu", priceCents: 2280 },
  { id: "satay-chicken", name: "Satay Chicken", priceCents: 2280 },
  { id: "oyster-stir-fry", name: "Oyster Sauce Stir-Fry", priceCents: 2080,
    choices: [{ id: "protein", label: "Protein", required: true, options: [{ label: "Chicken", delta: 0 }, { label: "Wagyu", delta: 200 }] }] },
  { id: "muc-rang-muoi", name: "Salt & Pepper Calamari", priceCents: 2280 },
  { id: "tom-rang-muoi", name: "Salt & Pepper Prawn", priceCents: 2680 },
  { id: "suon-ga-rang-muoi", name: "Salt & Pepper Chicken Ribs", priceCents: 2180 },
  { id: "noodle-soup-crispy-chicken", name: "Crispy Skin Chicken Noodle Soup", priceCents: 1980, choices: [{ id: "greens", label: "Greens", required: false, options: [{ label: "With greens", delta: 0 }, { label: "No greens", delta: 0 }] }] },
  { id: "noodle-soup-pork-chop", name: "Grilled Pork Chop Noodle Soup", priceCents: 1980, choices: [{ id: "greens", label: "Greens", required: false, options: [{ label: "With greens", delta: 0 }, { label: "No greens", delta: 0 }] }] },
  { id: "noodle-soup-wonton-charsiu", name: "Char Siu Pork & Wontons Noodle Soup", priceCents: 2080, choices: [{ id: "greens", label: "Greens", required: false, options: [{ label: "With greens", delta: 0 }, { label: "No greens", delta: 0 }] }] },
  { id: "noodle-soup-seafood", name: "Combination Seafood Noodle Soup", priceCents: 2280, choices: [{ id: "greens", label: "Greens", required: false, options: [{ label: "With greens", delta: 0 }, { label: "No greens", delta: 0 }] }] },
  { id: "mi-kho-ga-rang-muoi", name: "Salt & Pepper Chicken Dry Noodle", priceCents: 2080 },
  { id: "mi-kho-suon-nuong", name: "Grilled Pork Chop Dry Noodle", priceCents: 2080 },
  { id: "mi-xao-hu-tieu", name: "Dry Noodles in Chef's Special Sauce", priceCents: 2080,
    choices: [{ id: "noodle", label: "Noodle", required: true, options: [{ label: "Egg Noodles", delta: 0 }, { label: "Flat Rice Noodles", delta: 0 }] }, { id: "protein", label: "Chicken or Wagyu", required: true, options: [{ label: "Chicken", delta: 0 }, { label: "Wagyu", delta: 200 }] }] },
  { id: "mi-xao-trung", name: "Crispy Noodle Stir-Fry", priceCents: 2080,
    choices: [{ id: "noodle", label: "Noodle", required: true, options: [{ label: "Soft Egg Noodles", delta: 0 }, { label: "Flat Rice Noodles", delta: 0 }] }, { id: "protein", label: "Chicken, Wagyu or seafood", required: true, options: [{ label: "Chicken", delta: 0 }, { label: "Wagyu", delta: 200 }, { label: "Seafood", delta: 200 }] }] },
  { id: "dau-hu-satay", name: "Wok Stir-Fried Tofu in Satay Sauce", priceCents: 2180 },
  { id: "dau-hu-rang-muoi", name: "Salt & Pepper Tofu", priceCents: 2080 },
  { id: "bun-chay-spring-rolls", name: "Vegetarian Spring Roll Vermicelli Bowl", priceCents: 1980 },
  { id: "com-dau-hu-xa-ot", name: "Lemongrass Chilli Tofu with Jasmine Rice", priceCents: 1980 },
  { id: "soda-chanh-bac-ha", name: "Fresh Lemon & Mint Soda", priceCents: 700 },
  { id: "soda-vai-bac-ha", name: "Lychee & Mint Soda", priceCents: 800 },
  { id: "tra-dao", name: "Peach Iced Tea", priceCents: 800 },
  { id: "tra-vai", name: "Lychee Iced Tea", priceCents: 800 },
  { id: "tra-chanh", name: "Lemon Iced Tea", priceCents: 700 },
  { id: "bun-bo-hue", name: "Spicy Beef Soup (Bún Bò Huế)", priceCents: 2080, choices: [{ id: "spiciness", label: "Spiciness", required: false, options: [{ label: "Regular spicy", delta: 0 }, { label: "Less spicy", delta: 0 }] }, { id: "greens", label: "Greens", required: false, options: [{ label: "With greens", delta: 0 }, { label: "No greens", delta: 0 }] }] },
  { id: "mi-kho-bo-luc-lac", name: "Wok Pepper Cubed Wagyu Dry Noodle", priceCents: 2500 },
  { id: "mi-kho-ga-da-gion", name: "Crispy Skin Chicken Dry Noodle", priceCents: 1980 },
  { id: "bun-cha-gio-thit", name: "Meat Spring Rolls Vermicelli", priceCents: 1980 },
  { id: "cha-gio-chay", name: "Vegetarian Spring Rolls (4pcs)", priceCents: 1180 },
  { id: "chanh-lime-bitters", name: "Lemon, Lime & Bitters", priceCents: 700 },
  { id: "nuoc-dua", name: "Coconut Water", priceCents: 700 },
  { id: "nuoc-suoi", name: "Bottled Water", priceCents: 400 },
  { id: "nuoc-ngot", name: "Soft Drinks", priceCents: 400 },
  { id: "ca-phe-sua-da", name: "Vietnamese Iced Coffee", priceCents: 700 },
  { id: "ca-phe-den-da", name: "Vietnamese Iced Long Black", priceCents: 700 },
  { id: "bac-xiu", name: "Sai Gon Style Coffee", priceCents: 700 },
  { id: "ca-phe-dua", name: "Coconut Coffee", priceCents: 800 },
  { id: "vai-dam-da", name: "Lychee Crushed", priceCents: 800 },
  { id: "veg-fried-rice", name: "Veg Fried Rice", priceCents: 1950 },
  { id: "tofu-rolls", name: "Tofu Rolls", priceCents: 980 },
  { id: "addon-plain-pho", name: "Plain Small Bowl Phở", priceCents: 800 },
  { id: "addon-jasmine-rice-small", name: "Jasmine Steam Rice (Small)", priceCents: 300 },
  { id: "addon-jasmine-rice-large", name: "Jasmine Steam Rice (Large)", priceCents: 500 },
  { id: "addon-tomato-rice-small", name: "Tomato Rice (Small)", priceCents: 400 },
  { id: "addon-tomato-rice-large", name: "Tomato Rice (Large)", priceCents: 600 },
  { id: "addon-fried-egg", name: "Fried Egg", priceCents: 300 },
  { id: "addon-pork-chop", name: "Grilled Pork Chop (1 pc)", priceCents: 800 },
  { id: "addon-crispy-chicken", name: "Crispy Skin Chicken (1 pc)", priceCents: 1400 },
  { id: "addon-extra-noodle", name: "Extra Noodle to a Dish", priceCents: 200 },
  { id: "addon-extra-meat", name: "Extra Meat to a Dish", priceCents: 400 }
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

// Table bookings (OpenTable-style flow, self-hosted).
// Statuses: new -> confirmed -> seated -> done. Cancel/reopen as for orders.
const BOOKING_STATUSES = ["new", "confirmed", "seated", "done", "cancelled"];
const ALLOWED_BOOKING_MOVES = {
  new: ["confirmed", "cancelled"],
  confirmed: ["seated", "cancelled"],
  seated: ["done", "cancelled"],
  done: [],
  cancelled: ["new"]
};

// Seating capacity (Van 2026-12-11): ~50 seats total, no outdoor seating.
// Online bookings are capped at ~30 seats per slot — the rest is kept for
// walk-ins ("còn khách lẻ nữa"). A booking holds its table for 90 minutes,
// so capacity is checked with overlap: a booking at slot S occupies
// S..S+90min. Occupancy at time t = guests of active bookings starting in
// (t-90, t]. A new booking is allowed only if occupancy + guests <= 30 at
// every 30-min point of its own window.
const SEAT_CAPACITY = 50;
const BOOKING_CAPACITY = 30;
const SEATING_MINUTES = 90;
const ACTIVE_BOOKING_STATUSES = ["new", "confirmed", "seated"];
const BOOKING_SLOTS = (() => {
  const out = [];
  const push = (m) => out.push(String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"));
  for (const [o, c] of [[11 * 60, 15 * 60], [17 * 60, 21 * 60 + 30]]) {
    for (let m = o; m <= c - 30; m += 30) push(m);
  }
  return out;
})();
function toMins(t) { const [h, m] = String(t).split(":").map(Number); return h * 60 + m; }
function occupancyAt(bookings, tMins) {
  // bookings: [{ booking_time: "HH:MM" | "HH:MM:SS", guests }]
  let n = 0;
  for (const b of bookings) {
    const s = toMins(b.booking_time);
    if (s <= tMins && tMins < s + SEATING_MINUTES) n += Number(b.guests) || 0;
  }
  return n;
}
function remainingForSlot(bookings, slot) {
  const s = toMins(slot);
  let worst = 0;
  for (let t = s; t < s + SEATING_MINUTES; t += 30) worst = Math.max(worst, occupancyAt(bookings, t));
  return BOOKING_CAPACITY - worst;
}
function totalRemainingForSlot(bookings, slot) {
  // Physical seats left in total (bookings + walk-in space), out of 50.
  const s = toMins(slot);
  let worst = 0;
  for (let t = s; t < s + SEATING_MINUTES; t += 30) worst = Math.max(worst, occupancyAt(bookings, t));
  return SEAT_CAPACITY - worst;
}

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

// Australian mobile only (Van 2027-01-01): exactly 10 digits starting 04,
// e.g. 04xx xxx xxx. Spaces are stripped; anything else is rejected.
// Returns the 10-digit string to store, or "" if invalid.
function normalizeAuMobile(v) {
  if (typeof v !== "string") return "";
  const digits = v.replace(/ /g, "");
  return /^04\d{8}$/.test(digits) ? digits : "";
}
const AU_MOBILE_ERROR = "Please enter an Australian mobile number starting with 04 (10 digits, e.g. 04xx xxx xxx).";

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

module.exports = { MENU, MENU_BY_ID, STATUSES, ALLOWED_MOVES, BOOKING_STATUSES, ALLOWED_BOOKING_MOVES, SEAT_CAPACITY, BOOKING_CAPACITY, SEATING_MINUTES, ACTIVE_BOOKING_STATUSES, BOOKING_SLOTS, occupancyAt, remainingForSlot, totalRemainingForSlot, configured, supabase, json, readBody, cleanStr, normalizeAuMobile, AU_MOBILE_ERROR, pinHash, checkPin, issueToken, verifyToken, bearerToken };
