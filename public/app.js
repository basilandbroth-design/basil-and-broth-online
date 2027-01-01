/* Basil and Broth — customer ordering + bookings + shop boards (Kitchen / Front).
   Single-page app, no build step. Prices shown here are display-only;
   the server recomputes every total from its own menu copy.
   Booking flow mirrors OpenTable (date + 30-min time grid + guests, then
   details); ordering mirrors Oolio pickup (fulfilment + ASAP/scheduled) with
   our own Delivery option added — no third-party accounts. */
"use strict";
const MENU = window.BB_MENU;
const ALL = MENU.allDishes;
const byId = Object.fromEntries(ALL.map((d) => [d.id, d]));
const $ = (s, r) => (r || document).querySelector(s);
const app = $("#app"), cartBar = $("#cartBar"), panelRoot = $("#panelRoot");
const bookWidget = $("#bookWidget");

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Search normalisation: "pho" must match "Phở" (strip diacritics, lowercase).
// Australian mobile (Van 2027-01-01): 04xxxxxxxx, 10 digits. Display grouped
// 04xx xxx xxx, send/store digits only.
const AU_MOBILE_ERROR = "Please enter an Australian mobile number starting with 04 (10 digits, e.g. 04xx xxx xxx).";
const auMobileDigits = (v) => String(v ?? "").replace(/ /g, "");
const isAuMobile = (v) => /^04\d{8}$/.test(auMobileDigits(v));
const fmtAuMobile = (v) => { const d = String(v ?? "").replace(/\D/g, "").slice(0, 10); return [d.slice(0, 4), d.slice(4, 7), d.slice(7, 10)].filter(Boolean).join(" "); };
const attachAuMobile = (input) => { if (input) input.addEventListener("input", () => { input.value = fmtAuMobile(input.value); }); };
const norm = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const money = (c) => c === null || c === undefined ? "Ask us" : "$" + (c / 100).toFixed(2);
const fmtClock = (iso) => iso ? new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
const fmtDur = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
const fmtDateShort = (isoDate) => {
  const d = new Date(isoDate + "T00:00:00");
  return isNaN(d) ? isoDate : d.toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short" });
};
const fmtTime12 = (hhmm) => {
  const [h, m] = String(hhmm).split(":").map(Number);
  if (isNaN(h)) return hhmm;
  const d = new Date(); d.setHours(h, m || 0, 0, 0);
  return d.toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit" }).toLowerCase();
};
const todayStr = () => {
  const t = new Date();
  return t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0");
};
const fmtSched = (iso) => {
  if (!iso) return "ASAP";
  const d = new Date(iso);
  const isToday = d.toDateString() === new Date().toDateString();
  return (isToday ? "Today" : fmtDateShort(d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"))) + ", " + d.toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit" }).toLowerCase();
};
// Guarded scroll (jsdom / old browsers may not implement scrollIntoView).
const scrollToEl = (el, opts) => { if (el && typeof el.scrollIntoView === "function") el.scrollIntoView(opts || { behavior: "smooth" }); };

// ---------- config ----------
// Opening hours confirmed by Van 2026-12-11: lunch 11:00-15:00, dinner 17:00-21:30, daily.
// Booking slots: 30-min grid, last slot 30 min before each session closes
// (lunch 11:00-14:30, dinner 17:00-21:00).
// Delivery has NO fee in v1 (nothing invented) — ask Van before charging one.
const SESSIONS = [{ open: "11:00", close: "15:00" }, { open: "17:00", close: "21:30" }];
const HOURS_LABEL = "11:00am – 3:00pm & 5:00pm – 9:30pm";
const SEAT_CAPACITY = 50; // Van 2026-12-11: ~50 seats total, no outdoor seating
const BOOKING_CAPACITY = 30; // Van 2026-12-11: online bookings capped at ~30 per slot — the rest is kept for walk-ins
const LARGE_PARTY = 6; // parties over 6 need a staff call to confirm
const SHOP_PHONE = "(02) 9727 3009";
const BOOKING_SLOTS = (() => {
  const out = [];
  const push = (m) => out.push(String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"));
  for (const s of SESSIONS) {
    const [oh, om] = s.open.split(":").map(Number);
    const [ch, cm] = s.close.split(":").map(Number);
    for (let m = oh * 60 + om; m <= ch * 60 + cm - 30; m += 30) push(m);
  }
  return out;
})();
const OCCASIONS = ["None", "Birthday", "Anniversary", "Business meal", "Date night", "Celebration", "Other"];

const RENOVATION_CLOSED = true; // Van 2026-12-25: Soft Opening Soon, orders/bookings locked until Van says open
const RENOVATION_MSG = "Soft Opening 6–8 January 2027 — 30% OFF! Book a table for 6 January onwards. Online ordering isn't open just yet — we can't wait to welcome you in store.";
function isOpenNow(now) {
  const d = now || new Date();
  if (RENOVATION_CLOSED) return false;
  const mins = d.getHours() * 60 + d.getMinutes();
  return SESSIONS.some((s) => {
    const [oh, om] = s.open.split(":").map(Number);
    const [ch, cm] = s.close.split(":").map(Number);
    return mins >= oh * 60 + om && mins < ch * 60 + cm;
  });
}
function nextSlotToday() {
  const d = new Date();
  let m = d.getHours() * 60 + d.getMinutes();
  m = Math.ceil((m + 1) / 30) * 30;
  const s = String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
  return BOOKING_SLOTS.includes(s) ? s : BOOKING_SLOTS[0];
}

// ---------- state ----------
let cart = {}; // lineKey -> { dishId, qty, note, choices: [{groupId, option}], choiceLabel, choiceDelta }
let filter = "all";
let selectedTags = new Set();
let searchQ = "";
let view = "menu"; // menu | shop-pin | shop-pick | board
let station = sessionStorage.getItem("bb-shop-role") || null;
let token = sessionStorage.getItem("bb-shop-token") || null;
let orders = [];
let bookings = [];
let boardFilter = "all";
let boardTab = "orders"; // front board: orders | bookings
let demo = false;
let lastOrder = null;
// Ordering fulfilment (Oolio-style): pickup / dine-in / delivery; ASAP vs scheduled.
let fulfilment = "pickup";
let whenMode = "asap"; // asap | scheduled
let schedDate = todayStr();
let schedTime = nextSlotToday();
// Booking draft (shared between the homepage widget and the booking panel).
let bookingDraft = { date: todayStr() < "2027-01-06" ? "2027-01-06" : todayStr(), time: "19:00", guests: 2, seating: "standard" };
let bookingOpen = false; // Viet Soul-style: booking form opens from Book now
let orderControlsOpen = false; // order choices open from Order now
let lastMenuTap = null; // tapped menu control + viewport top, for scroll restore
let cancelJumpCorrection = null; // cancels the pending category-jump settle check

// ---------- API client (live Supabase via /api/*, or demo mode in-browser) ----------
async function api(path, opts) {
  if (demo) return demoApi(path, opts);
  const res = await fetch(path, { headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) }, ...(opts || {}) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || ("Request failed (" + res.status + ")"));
  return data;
}
function demoKey() { return "bb-demo-orders"; }
function demoLoad() { try { return JSON.parse(localStorage.getItem(demoKey()) || "[]"); } catch { return []; } }
function demoSave(list) { localStorage.setItem(demoKey(), JSON.stringify(list)); }
function demoBookingsKey() { return "bb-demo-bookings"; }
function demoBookingsLoad() { try { return JSON.parse(localStorage.getItem(demoBookingsKey()) || "[]"); } catch { return []; } }
function demoBookingsSave(list) { localStorage.setItem(demoBookingsKey(), JSON.stringify(list)); }
// Demo-mode copy of the server capacity math: 30 bookable online of 50 total, 90-min seating.
function demoRemaining(bookings, slot) {
  const toM = (t) => { const [h, m] = String(t).split(":").map(Number); return h * 60 + m; };
  const occ = (t) => bookings.reduce((n, b) => { const s = toM(b.booking_time); return n + (s <= t && t < s + 90 ? Number(b.guests) || 0 : 0); }, 0);
  const s = toM(slot);
  return 30 - Math.max(occ(s), occ(s + 30), occ(s + 60));
}
function demoTotalRemaining(bookings, slot) {
  const toM = (t) => { const [h, m] = String(t).split(":").map(Number); return h * 60 + m; };
  const occ = (t) => bookings.reduce((n, b) => { const s = toM(b.booking_time); return n + (s <= t && t < s + 90 ? Number(b.guests) || 0 : 0); }, 0);
  const s = toM(slot);
  return 50 - Math.max(occ(s), occ(s + 30), occ(s + 60));
}
function demoChoiceDelta(dish, choices) {
  if (!dish.choices || !dish.choices.length) return { delta: 0, label: "" };
  let delta = 0; const labels = [];
  for (const g of dish.choices) {
    const picked = (choices || []).find((c) => c && c.groupId === g.id);
    if (!picked) continue;
    const opt = g.options.find((o) => o.label === picked.option);
    if (opt) { delta += opt.delta || 0; labels.push(opt.label); }
  }
  return { delta, label: labels.join(" · ") };
}
async function demoApi(path, opts) {
  const body = opts && opts.body ? JSON.parse(opts.body) : {};
  if (path === "/api/place-order") {
    const list = demoLoad();
    const id = list.length ? Math.max(...list.map((o) => o.id)) + 1 : 1;
    let total = 0;
    const items = body.items.map((it) => {
      const d = byId[it.dishId];
      const { delta, label } = demoChoiceDelta(d || {}, it.choices || []);
      const unit = d && d.priceCents !== null ? d.priceCents + delta : null;
      if (unit !== null) total += unit * it.qty;
      const fullNote = [label ? "Choice: " + label : "", it.note || ""].filter(Boolean).join(" — ");
      return { dish_id: it.dishId, dish_name: d?.name || it.dishId, qty: it.qty, price_cents: unit, note: fullNote };
    });
    const order = { id, code: "BB-" + String(id).padStart(3, "0"), customer_name: body.name, phone: body.phone, order_type: body.orderType, order_note: body.orderNote || "", delivery_address: body.deliveryAddress || "", scheduled_at: body.scheduledAt || null, status: "new", total_cents: total, has_ask_items: body.items.some((it) => byId[it.dishId]?.priceCents === null), created_at: new Date().toISOString(), started_at: null, ready_at: null, items };
    list.unshift(order); demoSave(list);
    return { ok: true, code: order.code, totalCents: total, hasAskItems: order.has_ask_items, createdAt: order.created_at, orderType: order.order_type, scheduledAt: order.scheduled_at, deliveryAddress: order.delivery_address };
  }
  if (path === "/api/place-booking") {
    const list = demoBookingsLoad();
    const rem = demoRemaining(list.filter((b) => b.booking_date === body.date && ["new", "confirmed", "seated"].includes(b.status)), body.time);
    if (rem < Number(body.guests)) throw new Error(rem <= 0 ? "Sorry, that time is fully booked — please pick another time" : `Sorry, only ${rem} seat${rem === 1 ? "" : "s"} left at that time — please pick another time`);
    const id = list.length ? Math.max(...list.map((b) => b.id)) + 1 : 1;
    const bk = { id, code: "BK-" + String(id).padStart(3, "0"), first_name: body.firstName, last_name: body.lastName || "", phone: body.phone, email: body.email, booking_date: body.date, booking_time: body.time, guests: body.guests, seating: "standard", occasion: body.occasion || "", special_request: body.specialRequest || "", sms_updates: !!body.smsUpdates, status: "new", created_at: new Date().toISOString() };
    list.push(bk); demoBookingsSave(list);
    return { ok: true, code: bk.code, date: bk.booking_date, time: bk.booking_time, guests: bk.guests, seating: bk.seating };
  }
  if (path.startsWith("/api/booking-availability")) {
    const m = path.match(/date=(\d{4}-\d{2}-\d{2})/);
    const date = m ? m[1] : "";
    if (!date) throw new Error("A valid date is required");
    const list = demoBookingsLoad().filter((b) => b.booking_date === date && ["new", "confirmed", "seated"].includes(b.status));
    const slots = {};
    for (const s of BOOKING_SLOTS) slots[s] = { remaining: demoRemaining(list, s), totalRemaining: demoTotalRemaining(list, s) };
    return { ok: true, date, capacity: 30, totalCapacity: 50, slots };
  }
  if (path === "/api/list-bookings") {
    const list = demoBookingsLoad().sort((a, b) => (a.booking_date + a.booking_time).localeCompare(b.booking_date + b.booking_time));
    return { ok: true, bookings: list };
  }
  if (path === "/api/update-booking-status") {
    const list = demoBookingsLoad(); const b = list.find((x) => x.id === Number(body.bookingId));
    if (!b) throw new Error("Booking not found");
    const allowed = { new: ["confirmed", "cancelled"], confirmed: ["seated", "cancelled"], seated: ["done", "cancelled"], done: [], cancelled: ["new"] };
    if (!allowed[b.status].includes(body.status)) throw new Error("Cannot move booking from " + b.status + " to " + body.status);
    b.status = body.status; demoBookingsSave(list); return { ok: true };
  }
  if (path === "/api/shop-login") {
    if (String(body.pin) !== "2580") throw new Error("Incorrect PIN");
    return { ok: true, token: "demo-token" };
  }
  if (path === "/api/list-orders") return { ok: true, orders: demoLoad() };
  if (path === "/api/update-order-status") {
    const list = demoLoad(); const o = list.find((x) => x.id === Number(body.orderId));
    if (!o) throw new Error("Order not found");
    const allowed = { new: ["preparing", "cancelled"], preparing: ["ready", "cancelled"], ready: ["done", "cancelled"], done: [], cancelled: ["new"] };
    if (!allowed[o.status].includes(body.status)) throw new Error("Cannot move order from " + o.status + " to " + body.status);
    o.status = body.status;
    if (body.status === "preparing" && !o.started_at) o.started_at = new Date().toISOString();
    if (body.status === "ready") o.ready_at = new Date().toISOString();
    demoSave(list); return { ok: true };
  }
  if (path === "/api/change-pin") return { ok: true };
  throw new Error("Unknown demo endpoint " + path);
}

// ---------- cart ----------
// Line key: dishId alone for plain dishes, dishId + choices for dishes with
// modifiers, so the same dish with different choices stays separate lines.
function lineKey(dishId, choices) {
  if (!choices || !choices.length) return dishId;
  return dishId + "|" + choices.map((c) => c.groupId + "=" + c.option).join("|");
}
function cartCount() { return Object.values(cart).reduce((s, c) => s + c.qty, 0); }
function lineUnitPrice(c) { const d = byId[c.dishId]; return d && d.priceCents !== null ? d.priceCents + (c.choiceDelta || 0) : null; }
function cartPricedTotal() { return Object.values(cart).reduce((s, c) => { const u = lineUnitPrice(c); return s + (u === null ? 0 : u * c.qty); }, 0); }
function cartHasAsk() { return Object.values(cart).some((c) => byId[c.dishId]?.priceCents === null); }
function addToCart(dishId, qty, note, choices) {
  const d = byId[dishId]; if (!d || d.unavailable) return;
  const { delta, label } = demoChoiceDelta(d, choices || []);
  const key = lineKey(dishId, choices || []);
  const prev = cart[key];
  cart[key] = { dishId, qty: (prev?.qty || 0) + qty, note: note || prev?.note || "", choices: choices || [], choiceLabel: label, choiceDelta: delta };
  renderMenu(); renderCartBar();
  if (document.querySelector("#placeBtn")) openCart();
}
function setQty(key, qty) {
  if (qty <= 0) delete cart[key];
  else cart[key] = { ...cart[key], qty };
  renderMenu(); renderCartBar();
  // If the "Your order" panel is open, refresh it so the qty, line totals
  // and grand total update live (openCart keeps name/phone/note typed so far).
  if (document.querySelector("#placeBtn")) openCart();
}
function setNote(key, note) { if (cart[key]) cart[key].note = note.slice(0, 300); }

// ---------- booking availability (30 bookable online of 50 total, 90-min seating, overlap-aware) ----------
// The server (/api/booking-availability) is the source of truth; the widget
// only hides/greys full slots. A slot that cannot fit the party is disabled.
let availability = null; // { date, capacity, totalCapacity, slots: { "HH:MM": { remaining, totalRemaining } } }
async function loadAvailability(dateStr) {
  try {
    const res = await api("/api/booking-availability?date=" + dateStr);
    availability = res.date === dateStr ? res : null;
  } catch { availability = null; }
  return availability;
}
function slotRemaining(slot) {
  return availability && availability.slots && availability.slots[slot] ? availability.slots[slot].remaining : BOOKING_CAPACITY;
}
function slotTotalRemaining(slot) {
  return availability && availability.slots && availability.slots[slot] && availability.slots[slot].totalRemaining !== undefined ? availability.slots[slot].totalRemaining : SEAT_CAPACITY;
}
function timeOption(s, selected) {
  const r = slotRemaining(s);
  const label = r <= 0 ? `${fmtTime12(s)} — Full` : r < BOOKING_CAPACITY ? `${fmtTime12(s)} (${r} left)` : fmtTime12(s);
  return `<option value="${s}"${selected ? " selected" : ""}${r <= 0 ? " disabled" : ""}>${label}</option>`;
}
async function refreshWidgetTimes() {
  // Read the date from the field itself (not just the draft): the field is
  // what the customer sees, and its change may arrive without the draft
  // having been updated. Look the select up AFTER the fetch — the widget
  // may have re-rendered while we waited, which would orphan a captured
  // element and leave stale seats-left labels on screen.
  const dateStr = ($("#bkDate") && $("#bkDate").value) || bookingDraft.date;
  bookingDraft.date = dateStr;
  await loadAvailability(dateStr);
  const sel = $("#bkTime");
  if (!sel) return;
  sel.innerHTML = BOOKING_SLOTS.map((s) => timeOption(s, s === bookingDraft.time)).join("");
  if (slotRemaining(bookingDraft.time) <= 0) {
    const first = BOOKING_SLOTS.find((s) => slotRemaining(s) > 0);
    if (first) { bookingDraft.time = first; sel.value = first; }
  }
}

// ---------- booking: homepage widget + 2-step panel ----------
// Step 0 (widget): date / time / guests + gold "Find a table".
// Step 1 (panel): time grid (past slots greyed out, full slots show seats left).
// Step 2 (panel): details — first/last name, phone*, email*, occasion,
//   special request, SMS checkbox. Table held 5 min, kept 1h30, 10-min grace.
function renderBookingWidget() {
  if (!bookWidget) return;
  bookWidget.hidden = view !== "menu" || !bookingOpen;
  const guestOpts = Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}"${bookingDraft.guests === i + 1 ? " selected" : ""}>${i + 1} guest${i ? "s" : ""}</option>`).join("")
    + `<option value="13plus"${bookingDraft.guests === "13plus" ? " selected" : ""}>13+ (call us)</option>`;
  bookWidget.innerHTML = `
    <section class="book-widget" id="bookWidgetCard">
      <h2 class="serif">Book a table</h2>
      <p class="book-sub">Soft Opening 6–8 January — 30% OFF · Bookings open from 6 January · No card, no sign-in</p>
      <div class="book-fields">
        <label>Date<input type="date" id="bkDate" min="${todayStr() < "2027-01-06" ? "2027-01-06" : todayStr()}" value="${esc(bookingDraft.date)}"></label>
        <label>Time<select id="bkTime">${BOOKING_SLOTS.map((s) => timeOption(s, s === bookingDraft.time)).join("")}</select></label>
        <label>Guests<select id="bkGuests">${guestOpts}</select></label>
        <button class="cta-gold" type="button" id="findTableBtn">Find a table</button>
      </div>
      <p class="error" id="bkWidgetErr" hidden></p>
    </section>`;
  $("#bkDate").onchange = () => { bookingDraft.date = $("#bkDate").value || todayStr(); refreshWidgetTimes(); };
  $("#bkTime").onchange = () => { bookingDraft.time = $("#bkTime").value; };
  refreshWidgetTimes();
  $("#findTableBtn").onclick = () => {
    const err = $("#bkWidgetErr");
    bookingDraft.date = $("#bkDate").value || todayStr();
    bookingDraft.time = $("#bkTime").value;
    const g = $("#bkGuests").value;
    bookingDraft.guests = g === "13plus" ? "13plus" : Number(g);
    if (bookingDraft.guests === "13plus") {
      err.textContent = `For parties of 13 or more, please call us on ${SHOP_PHONE} and we will arrange your table.`;
      err.hidden = false; return;
    }
    if (bookingDraft.date < "2027-01-06") {
      err.textContent = "Bookings open from our Soft Opening on 6 January 2027 — please pick 6 January or later.";
      err.hidden = false; return;
    }
    err.hidden = true;
    openBookingStep1();
  };
}
function timeSlotDisabled(dateStr, slot) {
  if (dateStr !== todayStr()) return false;
  const now = new Date();
  const [h, m] = slot.split(":").map(Number);
  return h * 60 + m <= now.getHours() * 60 + now.getMinutes();
}
async function openBookingStep1() {
  const d = bookingDraft;
  await loadAvailability(d.date);
  const grid = BOOKING_SLOTS.map((s) => {
    const dis = timeSlotDisabled(d.date, s) || slotRemaining(s) < d.guests;
    const r = slotRemaining(s);
    const tag = r < BOOKING_CAPACITY ? ` · ${r <= 0 ? "Full" : r + " left"}` : "";
    return `<button type="button" class="slot${d.time === s ? " active" : ""}" data-slot="${s}"${dis ? " disabled" : ""}>${fmtTime12(s)}${tag}</button>`;
  }).join("");
  panelRoot.innerHTML = `<div class="panel"><div class="panel-inner">
    <h2 class="serif">Find a table</h2>
    <p><b>${fmtDateShort(d.date)}</b> · <b>${d.guests} guest${d.guests > 1 ? "s" : ""}</b> · <button class="note-link" type="button" id="bkChangeBtn">Change</button></p>
    <label>Pick a time</label>
    <div class="slot-grid">${grid}</div>
    ${d.guests > LARGE_PARTY ? `<p class="warn">Parties over 6 need confirmation from our team — we'll call you to confirm so we can serve you well.</p>` : ""}
    <p class="cat-note">Your table is held for 5 minutes while you confirm. We keep your table for 1 hour 30 minutes, with a 10-minute grace period after your reservation time.</p>
    <p class="error" id="bkErr" hidden></p>
    <button class="primary" type="button" id="bkToStep2">Continue</button>
    <button class="ghost" type="button" id="bkCancel">Close</button>
  </div></div>`;
  panelRoot.querySelectorAll("[data-slot]").forEach((b) => b.onclick = () => {
    bookingDraft.time = b.dataset.slot;
    panelRoot.querySelectorAll("[data-slot]").forEach((x) => x.classList.toggle("active", x === b));
  });
  $("#bkChangeBtn").onclick = () => { panelRoot.innerHTML = ""; const w = $("#bookWidgetCard"); if (w) scrollToEl(w, { behavior: "smooth", block: "center" }); };
  $("#bkCancel").onclick = () => { panelRoot.innerHTML = ""; };
  $("#bkToStep2").onclick = () => {
    if (timeSlotDisabled(bookingDraft.date, bookingDraft.time)) {
      const err = $("#bkErr"); err.textContent = "That time has already passed — please pick a later time."; err.hidden = false; return;
    }
    if (slotRemaining(bookingDraft.time) < bookingDraft.guests) {
      const err = $("#bkErr"); err.textContent = "Sorry, that time is fully booked for your party — please pick another time."; err.hidden = false; return;
    }
    openBookingStep2();
  };
}
function openBookingStep2() {
  const d = bookingDraft;
  panelRoot.innerHTML = `<div class="panel"><div class="panel-inner">
    <h2 class="serif">Add your details</h2>
    <p><b>${fmtDateShort(d.date)}</b> · <b>${fmtTime12(d.time)}</b> · <b>${d.guests} guest${d.guests > 1 ? "s" : ""}</b></p>
    <label for="bkFirst">Name / Nick Name *</label><input id="bkFirst" maxlength="60" placeholder="e.g. Minh" autocomplete="name">
    <label for="bkPhone">Phone *</label><input id="bkPhone" type="tel" inputmode="tel" maxlength="12" pattern="04[0-9]{2} [0-9]{3} [0-9]{3}" placeholder="04xx xxx xxx" autocomplete="tel-national">
    <label for="bkEmail">Email (optional)</label><input id="bkEmail" type="email" maxlength="120" placeholder="you@example.com" autocomplete="email">
    <label for="bkOccasion">Occasion (optional)</label>
    <select id="bkOccasion">${OCCASIONS.map((o) => `<option value="${o === "None" ? "" : esc(o)}">${esc(o)}</option>`).join("")}</select>
    <label for="bkRequest">Special request (optional)</label>
    <textarea id="bkRequest" rows="2" maxlength="500" placeholder="e.g. High chair, quiet corner…"></textarea>
    <label class="check-row"><input type="checkbox" id="bkSms"> Text me updates about my booking</label>
    ${d.guests > LARGE_PARTY ? `<p class="warn">Parties over 6 need confirmation from our team — we'll call you to confirm your booking so we can serve you well.</p>` : ""}
    <p class="cat-note">No card or payment needed. Your table is held for 5 minutes while you confirm.</p>
    <p class="error" id="bkErr2" hidden></p>
    <button class="primary" type="button" id="bkConfirmBtn">Confirm booking</button>
    <button class="ghost" type="button" id="bkBackBtn">← Back</button>
  </div></div>`;
  attachAuMobile($("#bkPhone"));
  $("#bkBackBtn").onclick = openBookingStep1;
  $("#bkConfirmBtn").onclick = async () => {
    const err = $("#bkErr2");
    const firstName = $("#bkFirst").value.trim();
    const lastName = ""; // single Name / Nick Name field (Van 2027-01-01)
    const phone = auMobileDigits($("#bkPhone").value);
    const email = $("#bkEmail").value.trim();
    if (!firstName) { err.textContent = "Please enter your name."; err.hidden = false; return; }
    if (!isAuMobile(phone)) { err.textContent = AU_MOBILE_ERROR; err.hidden = false; $("#bkPhone").focus(); return; }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { err.textContent = "Please enter a valid email, or leave it blank."; err.hidden = false; return; }
    try {
      const res = await api("/api/place-booking", { method: "POST", body: JSON.stringify({
        firstName, lastName, phone, email,
        date: bookingDraft.date, time: bookingDraft.time, guests: bookingDraft.guests,
        seating: bookingDraft.seating, occasion: $("#bkOccasion").value,
        specialRequest: $("#bkRequest").value, smsUpdates: $("#bkSms").checked
      }) });
      panelRoot.innerHTML = `<div class="panel"><div class="panel-inner" style="text-align:center">
        <h2 class="serif">${res.guests > LARGE_PARTY ? "Thanks — we'll call to confirm!" : "Table booked — thank you!"}</h2>
        <p>Your booking code is</p><p class="success-code">${esc(res.code)}</p>
        <p><b>${fmtDateShort(res.date)}</b> · <b>${fmtTime12(res.time)}</b> · <b>${res.guests} guest${res.guests > 1 ? "s" : ""}</b></p>
        ${res.guests > LARGE_PARTY
          ? `<p><b>Our team will call you to confirm</b> — parties over 6 need staff confirmation so we can serve you well. Please keep your phone handy.</p>`
          : `<p>Please show this code when you arrive. We may contact you on this number if anything changes.</p>`}
        <button class="primary" type="button" id="bkDoneBtn">Done</button>
      </div></div>`;
      $("#bkDoneBtn").onclick = () => { panelRoot.innerHTML = ""; };
    } catch (e) { err.textContent = e.message; err.hidden = false; }
  };
}
function openOrderChooser() {
  panelRoot.innerHTML = `<div class="panel"><div class="panel-inner" style="text-align:center">
    <h2 class="serif">Order from Basil and Broth</h2>
    <p>How would you like your order?</p>
    <button class="primary" type="button" id="chPickup">🥡 Pickup</button>
    <button class="primary" type="button" id="chDinein" style="background:var(--accent)">🍽️ Dine-in</button>
    <button class="primary" type="button" id="chDelivery" disabled aria-disabled="true" style="background:var(--gold);color:var(--accent-deep);opacity:.65;cursor:not-allowed">🛵 Delivery via Uber Eats — coming soon</button>
    <button class="ghost" type="button" id="chClose">Close</button>
  </div></div>`;
  const pick = (f) => { fulfilment = f; orderControlsOpen = true; panelRoot.innerHTML = ""; renderMenu(); scrollToEl(document.querySelector(".fulfil-bar"), { behavior: "smooth", block: "center" }); };
  $("#chPickup").onclick = () => pick("pickup");
  $("#chDinein").onclick = () => pick("dine-in");
  $("#chClose").onclick = () => { panelRoot.innerHTML = ""; };
}

// ---------- customer menu ----------
function dishBadges(d) {
  const tags = [];
  if (d.best) tags.push('<span class="badge">★ Best Seller</span>');
  (d.badges || []).forEach((b) => tags.push(`<span class="badge badge-tag">${esc(b)}</span>`));
  return tags.join("");
}
function dishCard(d) {
  const key = d.id;
  const c = cart[key];
  const closed = !isOpenNow() || d.unavailable;
  const price = d.priceCents === null ? '<span class="ask">Ask us</span>' : `<span class="price">${money(d.priceCents)}</span>`;
  const hasChoices = d.choices && d.choices.length > 0;
  const variantGroups = (d.choices || []).filter((g) => g.required);
  const allVariantPrices = variantGroups.flatMap((g) => g.options.map((o) => d.priceCents === null ? null : d.priceCents + (o.delta || 0)));
  const variantRows = (variantGroups.length > 1 && new Set(allVariantPrices).size === 1
    ? `<div class="variant-row"><span>${esc(variantGroups.map((g) => g.options.map((o) => o.label).join(" / ")).join(" · "))}</span><i></i><b>${allVariantPrices[0] === null ? "Ask us" : money(allVariantPrices[0])}</b></div>`
    : variantGroups.map((g) => {
      const prices = g.options.map((o) => d.priceCents === null ? null : d.priceCents + (o.delta || 0));
      if (new Set(prices).size === 1) {
        return `<div class="variant-row"><span>${esc(g.options.map((o) => o.label).join(" / "))}</span><i></i><b>${prices[0] === null ? "Ask us" : money(prices[0])}</b></div>`;
      }
      return g.options.map((o, i) => `<div class="variant-row"><span>${esc(o.label)}</span><i></i><b>${prices[i] === null ? "Ask us" : money(prices[i])}</b></div>`).join("");
    }).join("")) + ((d.choices || []).some((g) => g.id === "fried-egg") ? `<div class="variant-row"><span>With fried egg</span><i></i><b>+$3.00</b></div>` : "");
  return `<article class="card${d.wide ? " wide" : ""}${d.best ? " best" : ""}${closed ? " closed" : ""}" data-open-dish="${d.id}">
    ${dishBadges(d)}
    <img src="${d.img}" alt="${esc(d.name)}" loading="lazy">
    <div class="card-body">
      <h3>${esc(d.name)}</h3>
      <p class="desc">${esc(d.desc)}</p>
      ${variantRows ? `<div class="variant-list" aria-label="Options and prices">${variantRows}</div>` : ""}
      <div class="price-row">${variantGroups.length ? "<span></span>" : price}
        ${closed ? `<span class="unavail">${d.unavailable ? "Sorry, not available yet" : RENOVATION_CLOSED ? "Soft Opening Soon" : "Unavailable"}</span>`
          : c ? `<span class="qty-row"><button type="button" data-dec="${key}" aria-label="Remove one">−</button><b>${c.qty}</b><button type="button" data-inc="${key}" aria-label="Add one">+</button></span>`
          : `<button class="add-btn" type="button" data-add="${d.id}">${hasChoices ? "Choose options" : "Add · " + (d.priceCents === null ? "Ask us" : money(d.priceCents))}</button>`}
      </div>
      ${c && c.choiceLabel ? `<p class="choice-label">${esc(c.choiceLabel)}</p>` : ""}
      ${c ? `<button class="note-link" type="button" data-note="${key}">＋ Add note${c.note ? " — “" + esc(c.note) + "”" : ""}</button>
      <input class="note-input" data-noteinput="${key}" placeholder="e.g. Less spicy, no onion…" maxlength="300" value="${esc(c.note)}" hidden>` : ""}
    </div></article>`;
}
function schedSummary() {
  if (fulfilment === "dine-in") return "Dine-in · now";
  const label = fulfilment === "delivery" ? "Delivery" : "Pickup";
  return label + " · " + (whenMode === "asap" ? "ASAP" : fmtSched(schedDate + "T" + schedTime + ":00"));
}
function renderMenu(opts) {
  if (view !== "menu") return;
  // Category-pill tap (opts.jumpToCategory): the new category starts at its
  // heading, just under the sticky pill bar - no scroll-position preserve.
  // Every other re-render keeps the preserve behaviour below.
  const jumpToCategory = !!(opts && opts.jumpToCategory);
  if (cancelJumpCorrection) cancelJumpCorrection();
  // Replacing #app wholesale makes iOS Safari jump back to the top of the
  // menu after a category/option tap. Remember the tapped control and its
  // viewport position, then put its replacement back in the same place.
  const active = document.activeElement;
  // Only a real tap/keypress focuses the pill; a synthetic click (hero plate
  // resetting the filter) must not steal focus to the pill row.
  const hadPillFocus = jumpToCategory && active && app.contains(active) && active.hasAttribute && active.hasAttribute("data-filter");
  const anchorAttrs = ["data-filter", "data-tag-filter", "data-fulfil", "data-add", "data-inc", "data-dec"];
  let anchorSelector = "";
  let anchorTop = null;
  if (jumpToCategory) {
    // Skip anchor-preserve entirely; handled after render below.
  } else if (lastMenuTap && Date.now() - lastMenuTap.at < 1000) {
    anchorSelector = lastMenuTap.selector;
    anchorTop = lastMenuTap.top;
  } else if (active && app.contains(active)) {
    if (active.id) anchorSelector = "#" + CSS.escape(active.id);
    else {
      const attr = anchorAttrs.find((name) => active.hasAttribute(name));
      if (attr) anchorSelector = `[${attr}="${CSS.escape(active.getAttribute(attr))}"]`;
    }
    if (anchorSelector) anchorTop = active.getBoundingClientRect().top;
  }
  const previousScrollY = window.scrollY;
  lastMenuTap = null;
  if (bookWidget) bookWidget.hidden = !bookingOpen;
  const sticky = $("#stickyActions"); if (sticky) sticky.hidden = false;
  const closed = !isOpenNow();
  const cat = MENU.categories.find((c) => c.id === filter) || MENU.categories[0];
  const q = norm(searchQ.trim());
  const matchQ = (d) => !q || norm(d.name).includes(q) || norm(d.desc).includes(q);
  const matchTag = (d) => {
    const badges = d.badges || [];
    if (selectedTags.has("GF") && !badges.includes("GF")) return false;
    if (selectedTags.has("V") && !(d.cat === "chay" || badges.includes("V"))) return false;
    if (selectedTags.has("SPICY") && !badges.includes("SPICY")) return false;
    const origins = ["I", "M", "A"].filter((tag) => selectedTags.has(tag));
    return !origins.length || origins.some((tag) => badges.includes(tag));
  };
  const dishes = MENU.dishes.filter((d) => (filter === "all" || d.cat === filter) && matchTag(d) && matchQ(d));
  const pl = MENU.priceList.filter((d) => (filter === "all" || d.cat === filter) && matchTag(d) && matchQ(d));
  const heading = filter === "all" ? "Our menu" : cat.label;
  const whenRow = fulfilment === "dine-in" ? "" : `
    <div class="when-row"><span class="when-label">When?</span>
      <div class="seg when-seg"><button type="button" id="whenAsap" class="${whenMode === "asap" ? "active" : ""}">ASAP</button><button type="button" id="whenSched" class="${whenMode === "scheduled" ? "active" : ""}">Schedule</button></div>
      ${whenMode === "scheduled" ? `<div class="schedule-fields"><input type="date" id="schedDate" min="${todayStr()}" value="${esc(schedDate)}" aria-label="Scheduled date"><select id="schedTime" aria-label="Scheduled time">${BOOKING_SLOTS.map((s) => `<option value="${s}"${schedTime === s ? " selected" : ""}>${fmtTime12(s)}</option>`).join("")}</select></div>` : ""}
    </div>`;
  app.innerHTML = `
    ${closed ? `<div class="closed-banner">${RENOVATION_CLOSED ? RENOVATION_MSG : `We're currently closed — check back later. You can still browse the menu. <span class="cat-note">Open ${HOURS_LABEL} daily.</span>`}</div>` : ""}
    ${orderControlsOpen ? `<div class="fulfil-bar"><span class="fulfil-label">Order from…</span>
      <div class="seg fulfil-seg">
        <button type="button" data-fulfil="pickup" class="${fulfilment === "pickup" ? "active" : ""}">🥡 Pickup</button>
        <button type="button" data-fulfil="dine-in" class="${fulfilment === "dine-in" ? "active" : ""}">🍽️ Dine-in</button>
        <button type="button" disabled aria-disabled="true" title="Delivery via Uber Eats coming soon">🛵 Delivery via Uber Eats — coming soon</button>
      </div>
    </div>
    ${whenRow}
` : `<div class="order-options"><div><b>Ready to order?</b><span>Choose pickup, dine-in or delivery.</span></div><button type="button" id="openOrderOptionsBtn">Order options</button></div>`}
    <div class="filters">${MENU.categories.map((c) => `<button type="button" data-filter="${c.id}" class="${filter === c.id ? "active" : ""}">${c.label}</button>`).join("")}
      <input class="search-input" id="menuSearch" type="search" placeholder="Search dishes…" value="${esc(searchQ)}" aria-label="Search dishes">
    </div>
    <div class="menu-legend" aria-label="Filter dishes by label">${[["GF","Gluten free","legend-box"],["V","Vegetarian","legend-box"],["I","Imported seafood","legend-dot"],["M","Mixed-origin seafood","legend-dot"],["A","Australian seafood","legend-dot"],["SPICY","Spicy","legend-spicy"]].map(([id,label,cls]) => { const count = MENU.allDishes.filter((d) => id === "V" ? (d.cat === "chay" || (d.badges || []).includes("V")) : (d.badges || []).includes(id)).length; return `<button type="button" data-legend-filter="${id}" class="${selectedTags.has(id) ? "active" : ""}" aria-pressed="${selectedTags.has(id)}" ${count ? "" : `disabled aria-disabled="true" title="No dishes labelled ${label} yet"`}><b class="${cls}">${id === "SPICY" ? "🌶" : id}</b><span>${label}${count ? "" : " — none labelled yet"}</span>${selectedTags.has(id) ? `<span class="legend-check" aria-hidden="true">✓</span>` : ""}</button>`; }).join("")}</div>
    <div class="section-head"><h2>${esc(heading)}</h2><span class="cat-note">${esc(cat.note || "Menu v3 prices")}</span></div>
    ${dishes.length ? `<div class="grid">${dishes.map(dishCard).join("")}</div>` : pl.length ? "" : `<p class="menu-empty">${selectedTags.size ? "No dishes match the selected labels." : `No dishes match “${esc(searchQ)}”.`}</p>`}
    ${pl.length ? `<section class="pricelist"><h2>More dishes & drinks</h2><p class="cat-note">Sorry, smoothies are not available yet. We apologise for the inconvenience and hope to serve them soon.</p>
      ${pl.map((d) => `<div class="pl-row"><div class="pl-info" data-open-dish="${d.id}"><b>${esc(d.name)}</b><p>${esc(d.desc)}</p>
        ${cart[d.id] ? `<input class="note-input" data-noteinput="${d.id}" placeholder="Add a note for this dish…" maxlength="300" value="${esc(cart[d.id].note)}">` : ""}</div>
        <span class="price">${money(d.priceCents)}</span>
        ${(closed || d.unavailable) ? `<span class="unavail">${d.unavailable ? "Sorry, not available yet" : RENOVATION_CLOSED ? "Soft Opening Soon" : "Unavailable"}</span>`
          : cart[d.id] ? `<span class="qty-row"><button type="button" data-dec="${d.id}">−</button><b>${cart[d.id].qty}</b><button type="button" data-inc="${d.id}">+</button></span>`
          : `<button class="add-btn" type="button" data-add="${d.id}" style="flex:0 0 auto">Add</button>`}
      </div>`).join("")}</section>` : ""}`;
  const openOrderOptionsBtn = $("#openOrderOptionsBtn"); if (openOrderOptionsBtn) openOrderOptionsBtn.onclick = openOrderChooser;
  app.querySelectorAll("[data-legend-filter]").forEach((b) => b.onclick = () => {
    const tag = b.dataset.legendFilter;
    if (selectedTags.has(tag)) selectedTags.delete(tag); else selectedTags.add(tag);
    renderMenu();
  });
  app.querySelectorAll("[data-fulfil]").forEach((b) => b.onclick = () => { fulfilment = b.dataset.fulfil; renderMenu(); });
  const wa = $("#whenAsap"), ws = $("#whenSched");
  if (wa) wa.onclick = () => { whenMode = "asap"; renderMenu(); };
  if (ws) ws.onclick = () => { whenMode = "scheduled"; renderMenu(); };
  const sd = $("#schedDate"), st = $("#schedTime");
  if (sd) sd.onchange = () => { schedDate = sd.value || todayStr(); renderMenu(); };
  if (st) st.onchange = () => { schedTime = st.value; renderMenu(); };
  const si = $("#menuSearch");
  if (si) si.addEventListener("input", () => {
    searchQ = si.value;
    const pos = si.selectionStart;
    renderMenu();
    const again = $("#menuSearch");
    if (again) { again.focus({ preventScroll: true }); again.setSelectionRange(pos, pos); }
  });
  if (jumpToCategory) {
    const bar = app.querySelector(".filters");
    const activePill = bar ? bar.querySelector("button.active") : null;
    const head = app.querySelector(".section-head");
    // The re-render resets the pill row's sideways scroll, so bring the
    // active pill fully into view horizontally (inline-nearest) by moving
    // only the bar's own scrollLeft - the page itself must not jump.
    if (bar && activePill) {
      const barRect = bar.getBoundingClientRect();
      const pillRect = activePill.getBoundingClientRect();
      if (pillRect.left < barRect.left) bar.scrollLeft += pillRect.left - barRect.left - 12;
      else if (pillRect.right > barRect.right) bar.scrollLeft += pillRect.right - barRect.right + 12;
      // The tapped pill was replaced in the DOM; keep keyboard focus on its
      // replacement without letting focus scroll the page.
      if (hadPillFocus) activePill.focus({ preventScroll: true });
    }
    // Scroll to the top of the chosen category: heading sits one gap below
    // the sticky bar (bar height + 15px = 84px, matching the CSS
    // scroll-padding-top / scroll-margin-top). Explicit offset instead of
    // scrollIntoView so the two 84px CSS values cannot stack.
    if (head) {
      const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const offset = (bar ? bar.offsetHeight : 69) + 15;
      const top = Math.max(0, head.getBoundingClientRect().top + window.scrollY - offset);
      // Synchronous on purpose: the hero plate tap resets the filter via a
      // synthetic pill click, then immediately smooth-scrolls to the dish
      // card - that later scroll must win over this one, not be overridden
      // by a deferred frame.
      window.scrollTo({ top, behavior: reduceMotion ? "auto" : "smooth" });
      // The hero plate title wraps to two lines for long dish names, growing
      // the hero by ~37px and shifting the whole menu, so the heading can
      // land above/below target if the title changes during or just after
      // the scroll. For a real pill tap only (not the synthetic hero reset),
      // re-check when the scroll settles and once more shortly after, and
      // correct once if the heading is not clear under the bar. Only a
      // shift-sized deviation is corrected, so a deliberate scroll away is
      // never pulled back; any user touch/wheel/key, or another re-render,
      // cancels the check.
      if (opts.trusted) {
        let timer = null;
        const cleanup = () => {
          clearTimeout(timer);
          window.removeEventListener("scrollend", onScrollEnd);
          window.removeEventListener("pointerdown", cleanup);
          window.removeEventListener("wheel", cleanup);
          window.removeEventListener("touchmove", cleanup);
          window.removeEventListener("keydown", cleanup);
          if (cancelJumpCorrection === cleanup) cancelJumpCorrection = null;
        };
        const check = (final) => {
          const headNow = app.querySelector(".section-head");
          const headTop = headNow ? headNow.getBoundingClientRect().top : offset;
          const shifted = headTop >= offset - 60 && headTop <= 160 && (headTop < offset - 15 || headTop > 100);
          if (shifted) {
            cleanup();
            window.scrollTo({ top: Math.max(0, window.scrollY + headTop - offset), behavior: reduceMotion ? "auto" : "smooth" });
          } else if (!final) {
            clearTimeout(timer);
            timer = setTimeout(() => check(true), reduceMotion ? 400 : 1200);
          } else cleanup();
        };
        const onScrollEnd = () => check(false);
        cancelJumpCorrection = cleanup;
        window.addEventListener("scrollend", onScrollEnd, { once: true });
        window.addEventListener("pointerdown", cleanup, { once: true });
        window.addEventListener("wheel", cleanup, { once: true, passive: true });
        window.addEventListener("touchmove", cleanup, { once: true, passive: true });
        window.addEventListener("keydown", cleanup, { once: true });
        timer = setTimeout(() => check(false), reduceMotion ? 60 : 1100);
      }
    }
  } else if (anchorSelector && anchorTop !== null) {
    const replacement = app.querySelector(anchorSelector);
    if (replacement) {
      const delta = replacement.getBoundingClientRect().top - anchorTop;
      if (Math.abs(delta) > 1) window.scrollBy(0, delta);
    } else if (Math.abs(window.scrollY - previousScrollY) > 1) {
      window.scrollTo(0, previousScrollY);
    }
  }
}
function renderCartBar() {
  const n = cartCount();
  cartBar.innerHTML = n ? `<div class="cart-bar"><span><b>${n} item${n > 1 ? "s" : ""}</b> — ${money(cartPricedTotal())}${cartHasAsk() ? " + ask-us item(s)" : ""}</span><button type="button" id="viewCartBtn">View cart &amp; order</button></div>` : "";
  const b = $("#viewCartBtn"); if (b) b.onclick = openCart;
}

// ---------- dish detail modal (Oolio-style) ----------
function openDish(id) {
  const d = byId[id]; if (!d) return;
  const closed = !isOpenNow() || d.unavailable;
  const hasChoices = d.choices && d.choices.length > 0;
  const picked = {}; // groupId -> option label
  const base = d.priceCents;
  const choiceGroups = (d.choices || []).map((g) => `
    <fieldset class="choice-group" data-group="${g.id}">
      <legend>${esc(g.label)}${g.required ? " *" : ""}</legend>
      ${g.options.map((o) => `<label class="choice-opt"><input type="radio" name="choice-${g.id}" value="${esc(o.label)}"> ${esc(o.label)}${o.delta ? ` <span class="delta">${o.delta > 0 ? "+" : "−"}${money(Math.abs(o.delta))}</span>` : ""}</label>`).join("")}
    </fieldset>`).join("");
  panelRoot.innerHTML = `<div class="panel"><div class="panel-inner dish-modal">
    ${d.img ? `<img class="dish-photo" src="${d.img}" alt="${esc(d.name)}">` : ""}
    <h2 class="serif">${esc(d.name)}</h2>
    ${dishBadges(d)}
    <p class="desc">${esc(d.desc)}</p>
    <p class="allergy-note">Allergies? Please tell us in your note below — we take allergies seriously.</p>
    ${choiceGroups}
    <label for="dishNote">Note for this dish</label>
    <input class="note-input" id="dishNote" placeholder="e.g. Less spicy, no onion…" maxlength="300">
    <div class="modal-qty">
      <span class="qty-row"><button type="button" id="dishDec" aria-label="Remove one">−</button><b id="dishQty">1</b><button type="button" id="dishInc" aria-label="Add one">+</button></span>
      <span class="price" id="dishTotal">${base === null ? "Ask us" : money(base)}</span>
    </div>
    <p class="error" id="dishErr" hidden></p>
    ${closed ? `<div class="warn">${d.unavailable ? "Sorry, smoothies are not available yet. We apologise for the inconvenience and hope to serve them soon." : RENOVATION_CLOSED ? RENOVATION_MSG : `We're currently closed — check back later. Orders open ${HOURS_LABEL} daily.`}</div>` : ""}
    <button class="primary" type="button" id="dishAddBtn" ${closed ? "disabled" : ""}>${d.unavailable ? "Sorry, not available yet" : "Add to order" + (base === null ? "" : " · " + money(base))}</button>
    <button class="ghost" type="button" id="dishCloseBtn">Close</button>
  </div></div>`;
  let qty = 1;
  const refreshTotal = () => {
    let delta = 0;
    for (const g of (d.choices || [])) { const p = picked[g.id]; if (p) { const o = g.options.find((x) => x.label === p); if (o) delta += o.delta || 0; } }
    const unit = base === null ? null : base + delta;
    $("#dishTotal").textContent = unit === null ? "Ask us" : money(unit * qty);
    const btn = $("#dishAddBtn");
    btn.textContent = d.unavailable ? "Sorry, not available yet" : "Add to order" + (unit === null ? "" : " · " + money(unit * qty));
    return unit;
  };
  panelRoot.querySelectorAll(".choice-group input[type=radio]").forEach((r) => r.addEventListener("change", () => {
    picked[r.name.replace("choice-", "")] = r.value;
    refreshTotal();
  }));
  $("#dishDec").onclick = () => { qty = Math.max(1, qty - 1); $("#dishQty").textContent = qty; refreshTotal(); };
  $("#dishInc").onclick = () => { qty = Math.min(20, qty + 1); $("#dishQty").textContent = qty; refreshTotal(); };
  $("#dishCloseBtn").onclick = () => { panelRoot.innerHTML = ""; };
  $("#dishAddBtn").onclick = () => {
    const err = $("#dishErr");
    const choices = [];
    for (const g of (d.choices || [])) {
      if (g.required && !picked[g.id]) { err.textContent = `Please choose ${g.label}.`; err.hidden = false; return; }
      if (picked[g.id]) choices.push({ groupId: g.id, option: picked[g.id] });
    }
    addToCart(d.id, qty, $("#dishNote").value.trim(), choices);
    panelRoot.innerHTML = "";
  };
}

// ---------- cart panel / place order ----------
function openCart() {
  // Keep what the customer already typed when the panel re-renders (e.g. after a qty change).
  const prev = {
    name: document.querySelector("#custName") ? document.querySelector("#custName").value : "",
    phone: document.querySelector("#custPhone") ? document.querySelector("#custPhone").value : "",
    address: document.querySelector("#custAddress") ? document.querySelector("#custAddress").value : "",
    note: document.querySelector("#orderNote") ? document.querySelector("#orderNote").value : "",
    type: document.querySelector("#typeDinein.active") ? "dine-in"
      : (document.querySelector("#typeDelivery.active") ? "delivery"
      : (fulfilment === "dine-in" ? "dine-in" : fulfilment === "delivery" ? "delivery" : "takeaway"))
  };
  const lines = Object.entries(cart).map(([key, c]) => {
    const d = byId[c.dishId];
    const unit = lineUnitPrice(c);
    return `<div class="cart-line"><div class="nm"><b>${esc(d.name)}</b>${c.choiceLabel ? ` <span class="choice-label">(${esc(c.choiceLabel)})</span>` : ""} × ${c.qty} — ${unit === null ? "Ask us" : money(unit * c.qty)}
      <input class="note-input" data-noteinput="${key}" placeholder="Add a note for this dish…" maxlength="300" value="${esc(c.note)}" style="margin-top:6px"></div>
      <span class="qty-row"><button type="button" data-dec="${key}" aria-label="Remove one">−</button><input class="qty-input" type="number" min="0" max="20" inputmode="numeric" data-qtyinput="${key}" value="${c.qty}" aria-label="Quantity"><button type="button" data-inc="${key}" aria-label="Add one">+</button></span></div>`;
  }).join("");
  const closed = !isOpenNow();
  panelRoot.innerHTML = `<div class="panel"><div class="panel-inner">
    <h2 class="serif">Your order</h2>${lines}
    <p class="cat-note">${esc(schedSummary())}</p>
    <label for="custName">Name *</label><input id="custName" maxlength="80" placeholder="e.g. Minh">
    <label for="custPhone">Phone number *</label><input id="custPhone" type="tel" inputmode="tel" maxlength="12" pattern="04[0-9]{2} [0-9]{3} [0-9]{3}" placeholder="04xx xxx xxx" autocomplete="tel-national">
    <label>Order type</label><div class="seg"><button type="button" id="typeTakeaway">Pickup</button><button type="button" id="typeDinein">Dine-in</button><button type="button" id="typeDelivery">Delivery</button></div>
    <div id="addressWrap" hidden><label for="custAddress">Delivery address *</label><input id="custAddress" maxlength="200" placeholder="Street, suburb, postcode" autocomplete="street-address"></div>
    <label for="orderNote">Notes for the kitchen</label><textarea id="orderNote" rows="2" maxlength="500" placeholder="Less spicy, no onion, extra herbs…"></textarea>
    <p><b>Total (priced items): ${money(cartPricedTotal())}</b></p>
    ${cartHasAsk() ? `<div class="warn">Items marked “Ask us” have no price in our menu yet — we will confirm the price when we confirm your order.</div>` : ""}
    ${closed ? `<div class="warn">${RENOVATION_CLOSED ? RENOVATION_MSG : `We're currently closed — check back later. Orders open ${HOURS_LABEL} daily.`}</div>` : ""}
    <p class="error" id="cartErr" hidden></p>
    <button class="primary" type="button" id="placeBtn" ${closed ? "disabled" : ""}>Place order</button>
    <button class="ghost" type="button" id="closeCartBtn">Close</button>
  </div></div>`;
  let orderType = prev.type;
  const syncType = () => {
    fulfilment = orderType === "takeaway" ? "pickup" : orderType;
    $("#typeTakeaway").classList.toggle("active", orderType === "takeaway");
    $("#typeDinein").classList.toggle("active", orderType === "dine-in");
    $("#typeDelivery").classList.toggle("active", orderType === "delivery");
    $("#addressWrap").hidden = orderType !== "delivery";
    renderMenu();
  };
  $("#typeTakeaway").onclick = () => { orderType = "takeaway"; syncType(); };
  $("#typeDinein").onclick = () => { orderType = "dine-in"; syncType(); };
  $("#typeDelivery").onclick = () => { orderType = "delivery"; syncType(); };
  syncType();
  if (prev.name) $("#custName").value = prev.name;
  attachAuMobile($("#custPhone"));
  if (prev.phone) $("#custPhone").value = fmtAuMobile(prev.phone);
  if (prev.address) $("#custAddress").value = prev.address;
  if (prev.note) $("#orderNote").value = prev.note;
  $("#closeCartBtn").onclick = () => { panelRoot.innerHTML = ""; };
  $("#placeBtn").onclick = async () => {
    const err = $("#cartErr");
    const name = $("#custName").value.trim(), phone = auMobileDigits($("#custPhone").value);
    const address = $("#custAddress") ? $("#custAddress").value.trim() : "";
    if (!name) { err.textContent = "Please enter your name."; err.hidden = false; return; }
    if (!isAuMobile(phone)) { err.textContent = AU_MOBILE_ERROR; err.hidden = false; $("#custPhone").focus(); return; }
    if (orderType === "delivery" && !address) { err.textContent = "Please enter a delivery address."; err.hidden = false; return; }
    const scheduledAt = orderType === "dine-in" || whenMode === "asap" ? null : new Date(schedDate + "T" + schedTime + ":00").toISOString();
    const items = Object.values(cart).map((c) => ({ dishId: c.dishId, qty: c.qty, note: c.note || "", choices: c.choices || [] }));
    try {
      const res = await api("/api/place-order", { method: "POST", body: JSON.stringify({ name, phone, orderType, orderNote: $("#orderNote").value, deliveryAddress: address, scheduledAt, items }) });
      lastOrder = res; cart = {}; renderMenu(); renderCartBar();
      const payLine = res.orderType === "delivery"
        ? "Delivery is via Uber Eats — we will call you to confirm your order."
        : "Please pay at the counter when you pick up.";
      const whenLine = res.orderType === "dine-in" ? "Dine-in" : (res.orderType === "delivery" ? "Delivery" : "Pickup") + " · " + fmtSched(res.scheduledAt);
      panelRoot.innerHTML = `<div class="panel"><div class="panel-inner" style="text-align:center">
        <h2 class="serif">Order placed — thank you!</h2>
        <p>Your order code is</p><p class="success-code">${esc(res.code)}</p>
        <p><b>${esc(whenLine)}</b></p>
        ${res.orderType === "delivery" && res.deliveryAddress ? `<p>${esc(res.deliveryAddress)}</p>` : ""}
        <p>Total (priced items): <b>${money(res.totalCents)}</b></p>
        <p>${payLine}</p>
        ${res.hasAskItems ? `<div class="warn">Items marked “Ask us” have no price in our menu yet — we will confirm the price when we confirm your order.</div>` : ""}
        <button class="primary" type="button" id="orderMoreBtn">Order more</button>
        <button class="ghost" type="button" id="closeDoneBtn">Close</button>
      </div></div>`;
      $("#orderMoreBtn").onclick = () => { panelRoot.innerHTML = ""; };
      $("#closeDoneBtn").onclick = () => { panelRoot.innerHTML = ""; };
    } catch (e) { err.textContent = e.message; err.hidden = false; }
  };
}

// ---------- shop: PIN, station picker, boards ----------
function goShop() {
  const hash = location.hash;
  if (hash === "#shop/kitchen" || hash === "#shop/front") station = hash.split("/")[1];
  else if (location.search.includes("shop=kitchen")) station = "kitchen";
  else if (location.search.includes("shop=front")) station = "front";
  if (station) sessionStorage.setItem("bb-shop-role", station);
  view = token ? (station ? "board" : "shop-pick") : "shop-pin";
  renderShop();
}
function renderShop() {
  panelRoot.innerHTML = ""; cartBar.innerHTML = "";
  if (bookWidget) bookWidget.hidden = true;
  const sticky = $("#stickyActions"); if (sticky) sticky.hidden = true;
  if (view === "shop-pin") {
    app.innerHTML = `<div class="shop-box"><h2 class="serif">🔒 Shop sign-in</h2><p>Enter the shop PIN to open the order board.</p>
      <input id="pinInput" type="password" inputmode="numeric" maxlength="8" placeholder="••••" autocomplete="off">
      <p class="error" id="pinErr" hidden></p>
      <button class="primary" type="button" id="pinBtn">Sign in</button>
      <button class="ghost" type="button" id="pinBack">← Back to menu</button></div>`;
    const tryLogin = async () => {
      const err = $("#pinErr");
      try {
        const res = await api("/api/shop-login", { method: "POST", body: JSON.stringify({ pin: $("#pinInput").value.trim() }) });
        token = res.token; sessionStorage.setItem("bb-shop-token", token);
        view = station ? "board" : "shop-pick"; renderShop(); loadOrders();
      } catch (e) { err.textContent = e.message; err.hidden = false; }
    };
    $("#pinBtn").onclick = tryLogin;
    $("#pinInput").onkeydown = (e) => { if (e.key === "Enter") tryLogin(); };
    $("#pinBack").onclick = () => { location.hash = ""; view = "menu"; renderBookingWidget(); renderMenu(); renderCartBar(); };
    setTimeout(() => $("#pinInput") && $("#pinInput").focus(), 50);
  } else if (view === "shop-pick") {
    app.innerHTML = `<div class="shop-box"><h2 class="serif">Choose your station</h2><p>This iPad will remember your choice.</p>
      <div class="station-cards">
        <button type="button" data-station="kitchen">🍳<br><b>Kitchen</b><br><small>Dishes, notes &amp; timers</small></button>
        <button type="button" data-station="front">🛎️<br><b>Front</b><br><small>Customers, totals &amp; pickup</small></button>
      </div>
      <button class="ghost" type="button" id="pickBack">← Back to menu</button>
      <button class="ghost" type="button" id="pickOut">Sign out</button></div>`;
    app.querySelectorAll("[data-station]").forEach((b) => b.onclick = () => { station = b.dataset.station; sessionStorage.setItem("bb-shop-role", station); location.hash = "#shop/" + station; view = "board"; renderShop(); loadOrders(); });
    $("#pickBack").onclick = () => { location.hash = ""; view = "menu"; renderBookingWidget(); renderMenu(); renderCartBar(); };
    $("#pickOut").onclick = signOut;
  } else if (view === "board") {
    renderBoard();
  }
  // The shop board renders in #app below the hero; without scrolling, tapping
  // Shop at the top looks like nothing happened (Van 2026-12-21).
  requestAnimationFrame(() => scrollToEl(app, { behavior: "smooth", block: "start" }));
}
async function loadOrders() {
  try { const res = await api("/api/list-orders"); orders = res.orders || []; }
  catch (e) { if (String(e.message).includes("sign-in")) signOut(); }
  if (view === "board") renderBoard();
}
async function loadBookings() {
  try { const res = await api("/api/list-bookings"); bookings = res.bookings || []; }
  catch (e) { if (String(e.message).includes("sign-in")) signOut(); }
  if (view === "board") renderBoard();
}
function signOut() {
  token = null; sessionStorage.removeItem("bb-shop-token");
  location.hash = ""; view = "menu"; station = null; sessionStorage.removeItem("bb-shop-role");
  renderBookingWidget(); renderMenu(); renderCartBar();
}
function statusLabel(s) { return { new: "New", preparing: "Preparing", ready: "Ready", done: "Done", cancelled: "Cancelled", confirmed: "Confirmed", seated: "Seated" }[s] || s; }
function typeLabel(t) { return t === "dine-in" ? "Dine-in" : t === "delivery" ? "Delivery" : "Takeaway"; }
function orderCard(o) {
  const isKitchen = station === "kitchen";
  const items = (o.items || []).map((it) => `
    <div class="dish">${esc(it.dish_name)} × ${it.qty}${!isKitchen && it.price_cents !== null ? ` — ${money(it.price_cents * it.qty)}` : ""}${!isKitchen && it.price_cents === null ? " — Ask us" : ""}</div>
    ${it.note ? `<div class="item-note">📝 ${esc(it.note)}</div>` : ""}`).join("");
  let timer = "";
  if (o.status === "preparing" && o.started_at) timer = `<div>Preparing: <span class="timer" data-timer="${o.started_at}">0:00</span></div>`;
  if ((o.status === "ready" || o.status === "done") && o.ready_at) timer = `<div>Ready in <b>${fmtDur(new Date(o.ready_at) - new Date(o.created_at))}</b> · ordered ${fmtClock(o.created_at)} · ready ${fmtClock(o.ready_at)}</div>`;
  const whenLine = o.scheduled_at ? `<div>⏰ ${typeLabel(o.order_type)} · ${fmtSched(o.scheduled_at)}</div>` : "";
  const addrLine = o.order_type === "delivery" && o.delivery_address ? `<div>📍 ${esc(o.delivery_address)}</div>` : "";
  const actions = [];
  if (isKitchen) {
    if (o.status === "new") actions.push(`<button class="btn-go" type="button" data-move="${o.id}:preparing">Start preparing</button>`);
    if (o.status === "preparing") actions.push(`<button class="btn-ready" type="button" data-move="${o.id}:ready">Mark ready</button>`);
    if (o.status === "ready") actions.push(`<span>Ready — waiting for front</span>`);
  } else {
    if (o.status === "ready") actions.push(`<button class="btn-done" type="button" data-move="${o.id}:done">Mark collected / served</button>`);
    if (o.status === "new" || o.status === "preparing") actions.push(`<span>In kitchen</span>`);
    if (o.status !== "done" && o.status !== "cancelled") actions.push(`<button class="btn-danger" type="button" data-move="${o.id}:cancelled">Cancel</button>`);
    if (o.status === "cancelled") actions.push(`<button class="btn-ghost" type="button" data-move="${o.id}:new">Reopen</button>`);
  }
  return `<div class="order-card ${isKitchen ? "kitchen" : "front"}">
    <div class="meta"><b>${esc(o.code)}</b><span class="status ${o.status}">${statusLabel(o.status)}</span><span>${typeLabel(o.order_type)}</span><span>${fmtClock(o.created_at)}</span></div>
    ${whenLine}${addrLine}
    ${!isKitchen ? `<p><b>${esc(o.customer_name)}</b> · ${esc(o.phone)}</p>` : ""}
    ${items}
    ${o.order_note ? `<div class="order-note"><b>Note:</b> ${esc(o.order_note)}</div>` : ""}
    ${timer}
    ${!isKitchen ? `<p><b>Total: ${money(o.total_cents)}</b>${o.has_ask_items ? " + ask-us item(s) to price" : ""}</p>` : ""}
    <div class="order-actions">${actions.join("")}</div>
  </div>`;
}
function bookingCard(b) {
  const actions = [];
  if (b.status === "new") actions.push(`<button class="btn-go" type="button" data-bmove="${b.id}:confirmed">Confirm</button>`);
  if (b.status === "confirmed") actions.push(`<button class="btn-ready" type="button" data-bmove="${b.id}:seated">Mark seated</button>`);
  if (b.status === "seated") actions.push(`<button class="btn-done" type="button" data-bmove="${b.id}:done">Mark done</button>`);
  if (b.status !== "done" && b.status !== "cancelled") actions.push(`<button class="btn-danger" type="button" data-bmove="${b.id}:cancelled">Cancel</button>`);
  if (b.status === "cancelled") actions.push(`<button class="btn-ghost" type="button" data-bmove="${b.id}:new">Reopen</button>`);
  return `<div class="order-card front">
    <div class="meta"><b>${esc(b.code)}</b><span class="status ${b.status}">${statusLabel(b.status)}</span>${b.guests > LARGE_PARTY && b.status === "new" ? `<span class="badge-large">👥 Large party — call to confirm</span>` : ""}<span>${fmtDateShort(b.booking_date)} · ${fmtTime12(b.booking_time)}</span><span>${b.guests} guest${b.guests > 1 ? "s" : ""}</span><span>${b.seating === "outdoor" ? "Outdoor" : "Standard"}</span></div>
    <p><b>${esc(b.first_name)} ${esc(b.last_name)}</b> · ${esc(b.phone)} · ${esc(b.email)}${b.sms_updates ? " · 📱 SMS updates" : ""}</p>
    ${b.occasion ? `<div>🎉 Occasion: ${esc(b.occasion)}</div>` : ""}
    ${b.special_request ? `<div class="order-note"><b>Request:</b> ${esc(b.special_request)}</div>` : ""}
    <div class="order-actions">${actions.join("")}</div>
  </div>`;
}
function renderBoard() {
  const isKitchen = station === "kitchen";
  const showBookings = !isKitchen && boardTab === "bookings";
  const active = orders.filter((o) => ["new", "preparing", "ready"].includes(o.status));
  const newCount = orders.filter((o) => o.status === "new").length;
  const readyCount = orders.filter((o) => o.status === "ready").length;
  const upcomingBookings = bookings.filter((b) => ["new", "confirmed"].includes(b.status)).length;
  const largeNew = bookings.filter((b) => b.status === "new" && b.guests > LARGE_PARTY).length;
  // Seats-left summary for today on the bookings tab (availability endpoint).
  if (showBookings && (!availability || availability.date !== todayStr())) {
    loadAvailability(todayStr()).then(() => { if (boardTab === "bookings" && station !== "kitchen") renderBoard(); });
  }
  const seatsSummary = showBookings && availability && availability.date === todayStr()
    ? `<p class="cat-note">Seats left today — ${BOOKING_SLOTS.filter((s) => slotRemaining(s) < BOOKING_CAPACITY || slotTotalRemaining(s) < SEAT_CAPACITY).map((s) => `${fmtTime12(s)}: ${slotRemaining(s)} bookable (${slotTotalRemaining(s)} total)`).join(" · ") || `all ${BOOKING_CAPACITY} seats free for online booking at every time`}.</p><p class="cat-note">Online bookings capped at ${BOOKING_CAPACITY} per slot — the rest is kept for walk-ins.</p>`
    : "";
  const orderFilters = isKitchen
    ? [["all", "All active"], ["new", "New"], ["preparing", "Preparing"], ["ready", "Ready"]]
    : [["all", "All"], ["new", "New"], ["preparing", "Preparing"], ["ready", "Ready"], ["done", "Done"], ["cancelled", "Cancelled"]];
  const bookingFilters = [["all", "All"], ["new", "New"], ["confirmed", "Confirmed"], ["seated", "Seated"], ["done", "Done"], ["cancelled", "Cancelled"]];
  let listHtml = "";
  if (showBookings) {
    let list = bookings;
    if (boardFilter !== "all") list = list.filter((b) => b.status === boardFilter);
    listHtml = list.length ? list.map(bookingCard).join("") : "<p>No bookings here yet.</p>";
  } else {
    let list = isKitchen ? active : orders;
    if (boardFilter !== "all") list = list.filter((o) => o.status === boardFilter);
    if (!isKitchen) list = [...list].sort((a, b) => (a.status === "ready" ? -1 : b.status === "ready" ? 1 : 0) - 0 || new Date(b.created_at) - new Date(a.created_at));
    listHtml = list.length ? list.map(orderCard).join("") : "<p>No orders here yet.</p>";
  }
  app.innerHTML = `
    <div class="board-head"><h2 class="serif" style="margin:0">${isKitchen ? "🍳 Kitchen" : "🛎️ Front"} <small style="font-family:inherit;font-size:.8rem;color:var(--muted)">${isKitchen ? "Kitchen iPad" : "Front iPad"}</small></h2>
      <span style="flex:1"></span>
      <button type="button" id="switchStation">Switch to ${isKitchen ? "Front" : "Kitchen"}</button>
      <button type="button" id="refreshBtn">Refresh</button>
      <button type="button" id="changePinBtn">Change PIN</button>
      <button type="button" id="signOutBtn">Sign out</button>
      <button type="button" id="boardBack">Back to menu</button></div>
    ${!isKitchen ? `<div class="board-tabs"><button type="button" data-tab="orders" class="${boardTab === "orders" ? "active" : ""}">Orders</button><button type="button" data-tab="bookings" class="${boardTab === "bookings" ? "active" : ""}">Bookings${upcomingBookings ? ` (${upcomingBookings})` : ""}</button></div>` : ""}
    ${isKitchen && newCount ? `<div class="banner">${newCount} new order${newCount > 1 ? "s" : ""} waiting to start preparing.</div>` : ""}
    ${!isKitchen && !showBookings && readyCount ? `<div class="banner">🛎️ ${readyCount} order${readyCount > 1 ? "s are" : " is"} ready to collect / serve — shown first below.</div>` : ""}
    ${!isKitchen && showBookings && upcomingBookings ? `<div class="banner">📅 ${upcomingBookings} upcoming booking${upcomingBookings > 1 ? "s" : ""} to confirm.${largeNew ? ` 👥 ${largeNew} large ${largeNew > 1 ? "parties need" : "party needs"} a call to confirm.` : ""}</div>` : ""}
    ${seatsSummary}
    <div class="filters">${(showBookings ? bookingFilters : orderFilters).map(([id, label]) => `<button type="button" data-bfilter="${id}" class="${boardFilter === id ? "active" : ""}">${label}</button>`).join("")}</div>
    ${listHtml}`;
  $("#switchStation").onclick = () => { station = isKitchen ? "front" : "kitchen"; sessionStorage.setItem("bb-shop-role", station); location.hash = "#shop/" + station; renderBoard(); };
  $("#refreshBtn").onclick = () => { loadOrders(); if (!isKitchen) loadBookings(); };
  $("#signOutBtn").onclick = signOut;
  $("#boardBack").onclick = () => { location.hash = ""; view = "menu"; renderBookingWidget(); renderMenu(); renderCartBar(); };
  $("#changePinBtn").onclick = async () => {
    const current = prompt("Current PIN:");
    if (current === null) return;
    const next = prompt("New PIN (4–8 digits):");
    if (next === null) return;
    try { await api("/api/change-pin", { method: "POST", body: JSON.stringify({ currentPin: current, newPin: next }) }); alert("PIN changed. Please sign in again with the new PIN."); signOut(); }
    catch (e) { alert(e.message); }
  };
  app.querySelectorAll("[data-bfilter]").forEach((b) => b.onclick = () => { boardFilter = b.dataset.bfilter; renderBoard(); });
  app.querySelectorAll("[data-tab]").forEach((b) => b.onclick = () => { boardTab = b.dataset.tab; boardFilter = "all"; if (boardTab === "bookings") loadBookings(); else renderBoard(); });
  app.querySelectorAll("[data-move]").forEach((b) => b.onclick = async () => {
    const [id, status] = b.dataset.move.split(":");
    try { await api("/api/update-order-status", { method: "POST", body: JSON.stringify({ orderId: Number(id), status }) }); await loadOrders(); }
    catch (e) { alert(e.message); }
  });
  app.querySelectorAll("[data-bmove]").forEach((b) => b.onclick = async () => {
    const [id, status] = b.dataset.bmove.split(":");
    try { await api("/api/update-booking-status", { method: "POST", body: JSON.stringify({ bookingId: Number(id), status }) }); await loadBookings(); }
    catch (e) { alert(e.message); }
  });
}

// ---------- global events, routing, timers ----------
// iOS Safari does not always focus a tapped button, so capture the control
// before its click handler re-renders the menu and loses the scroll place.
document.addEventListener("click", (e) => {
  const control = e.target.closest("[data-filter],[data-tag-filter],[data-fulfil],[data-add],[data-inc],[data-dec],#whenAsap,#whenSched,#menuSearch");
  if (!control || !app.contains(control)) return;
  let selector = "";
  if (control.id) selector = "#" + CSS.escape(control.id);
  else {
    const attr = ["data-filter", "data-tag-filter", "data-fulfil", "data-add", "data-inc", "data-dec"]
      .find((name) => control.hasAttribute(name));
    if (attr) selector = `[${attr}="${CSS.escape(control.getAttribute(attr))}"]`;
  }
  if (selector) lastMenuTap = { selector, top: control.getBoundingClientRect().top, at: Date.now() };
}, true);
document.addEventListener("click", (e) => {
  // Tap the dimmed area around an open order sheet to close it.
  if (e.target.classList && e.target.classList.contains("panel")) { panelRoot.innerHTML = ""; return; }
  // Clicks inside inputs/textareas/selects (note box, search, date pickers)
  // must not trigger card/modal actions.
  if (e.target.closest("input, textarea, select")) return;
  const t = e.target.closest("[data-add],[data-inc],[data-dec],[data-filter],[data-note]");
  if (t) {
    if (t.dataset.add) {
      const d = byId[t.dataset.add];
      if (d && d.choices && d.choices.length) { openDish(d.id); return; }
      addToCart(t.dataset.add, 1, "", []);
    }
    if (t.dataset.inc) setQty(t.dataset.inc, (cart[t.dataset.inc]?.qty || 0) + 1);
    if (t.dataset.dec) setQty(t.dataset.dec, (cart[t.dataset.dec]?.qty || 0) - 1);
    if (t.dataset.filter) { filter = t.dataset.filter; renderMenu({ jumpToCategory: true, trusted: e.isTrusted }); }
    if (t.dataset.note) {
      const input = document.querySelector(`[data-noteinput="${CSS.escape(t.dataset.note)}"]`);
      if (input) { input.hidden = false; input.focus(); }
    }
    return;
  }
  const dishEl = e.target.closest("[data-open-dish]");
  if (dishEl && view === "menu") openDish(dishEl.dataset.openDish);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && panelRoot.innerHTML) panelRoot.innerHTML = "";
});
document.addEventListener("input", (e) => {
  const t = e.target.closest("[data-noteinput]");
  if (t) setNote(t.dataset.noteinput, t.value);
});
document.addEventListener("change", (e) => {
  // Editable quantity in the "Your order" panel: type a number, 0 removes the dish.
  const t = e.target.closest("[data-qtyinput]");
  if (!t) return;
  let q = parseInt(t.value, 10);
  if (isNaN(q) || q < 0) q = 0;
  if (q > 20) q = 20;
  setQty(t.dataset.qtyinput, q);
});
window.addEventListener("hashchange", () => {
  if (location.hash.startsWith("#shop")) { view = "shop-pin"; goShop(); }
  else if (view !== "menu") { view = "menu"; renderBookingWidget(); renderMenu(); renderCartBar(); }
});
setInterval(() => { // live Preparing timers (1s) + board auto-refresh (15s)
  document.querySelectorAll("[data-timer]").forEach((el) => { el.textContent = fmtDur(Date.now() - new Date(el.dataset.timer)); });
}, 1000);
setInterval(() => { if (view === "board" && token) { loadOrders(); if (station === "front") loadBookings(); } }, 15000);

// Theme toggle
const themeBtn = $("#themeBtn");
function applyTheme() {
  const dark = localStorage.getItem("bb-theme") === "dark";
  document.documentElement.dataset.theme = dark ? "dark" : "";
  themeBtn.textContent = dark ? "☀️ Light" : "🌙 Dark";
}
themeBtn.onclick = () => { localStorage.setItem("bb-theme", localStorage.getItem("bb-theme") === "dark" ? "light" : "dark"); applyTheme(); };
applyTheme();

// Hero + sticky CTAs (Viet Soul-style quick actions)
function openBooking() {
  bookingOpen = true;
  renderBookingWidget();
  const w = $("#bookWidgetCard");
  if (w) scrollToEl(w, { behavior: "smooth", block: "center" });
}
const bookNowBtn = $("#bookNowBtn");
if (bookNowBtn) bookNowBtn.onclick = openBooking;
const orderNowBtn = $("#orderNowBtn");
if (orderNowBtn) orderNowBtn.onclick = openOrderChooser;
const stickyBookBtn = $("#stickyBookBtn");
if (stickyBookBtn) stickyBookBtn.onclick = openBooking;
const stickyOrderBtn = $("#stickyOrderBtn");
if (stickyOrderBtn) stickyOrderBtn.onclick = openOrderChooser;
// Tapping Shop when the hash is already #shop fires no hashchange, so route
// the click explicitly (also scrolls the PIN/board into view via renderShop).
document.querySelectorAll('a[href="#shop"]').forEach((a) => a.addEventListener("click", () => setTimeout(goShop, 0)));

// ---------- init ----------
(async function init() {
  try {
    const res = await fetch("/api/health");
    const data = await res.json().catch(() => ({}));
    demo = !data.configured;
  } catch { demo = true; }
  $("#demoBanner").hidden = !demo;
  if (location.hash.startsWith("#shop") || location.search.includes("shop=")) goShop();
  else { renderBookingWidget(); renderMenu(); renderCartBar(); }
})();
