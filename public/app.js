/* Basil and Broth — customer ordering + shop boards (Kitchen / Front).
   Single-page app, no build step. Prices shown here are display-only;
   the server recomputes every total from its own menu copy. */
"use strict";
const MENU = window.BB_MENU;
const ALL = MENU.allDishes;
const byId = Object.fromEntries(ALL.map((d) => [d.id, d]));
const $ = (s, r) => (r || document).querySelector(s);
const app = $("#app"), cartBar = $("#cartBar"), panelRoot = $("#panelRoot");

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = (c) => c === null || c === undefined ? "Ask us" : "$" + (c / 100).toFixed(2);
const fmtClock = (iso) => iso ? new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
const fmtDur = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };

// ---------- state ----------
let cart = {}; // dishId -> { qty, note }
let filter = "all";
let view = "menu"; // menu | shop-pin | shop-pick | board
let station = sessionStorage.getItem("bb-shop-role") || null;
let token = sessionStorage.getItem("bb-shop-token") || null;
let orders = [];
let boardFilter = "all";
let demo = false;
let lastOrder = null;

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
async function demoApi(path, opts) {
  const body = opts && opts.body ? JSON.parse(opts.body) : {};
  if (path === "/api/place-order") {
    const list = demoLoad();
    const id = list.length ? Math.max(...list.map((o) => o.id)) + 1 : 1;
    const total = body.items.reduce((s, it) => s + (byId[it.dishId]?.priceCents || 0) * it.qty, 0);
    const order = { id, code: "BB-" + String(id).padStart(3, "0"), customer_name: body.name, phone: body.phone, order_type: body.orderType, order_note: body.orderNote || "", status: "new", total_cents: total, has_ask_items: body.items.some((it) => byId[it.dishId]?.priceCents === null), created_at: new Date().toISOString(), started_at: null, ready_at: null,
      items: body.items.map((it) => ({ dish_id: it.dishId, dish_name: byId[it.dishId]?.name || it.dishId, qty: it.qty, price_cents: byId[it.dishId]?.priceCents ?? null, note: it.note || "" })) };
    list.unshift(order); demoSave(list);
    return { ok: true, code: order.code, totalCents: total, hasAskItems: order.has_ask_items, createdAt: order.created_at };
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
function cartCount() { return Object.values(cart).reduce((s, c) => s + c.qty, 0); }
function cartPricedTotal() { return Object.entries(cart).reduce((s, [id, c]) => s + (byId[id].priceCents || 0) * c.qty, 0); }
function cartHasAsk() { return Object.keys(cart).some((id) => byId[id].priceCents === null); }
function setQty(id, qty) {
  if (qty <= 0) delete cart[id];
  else cart[id] = { qty, note: (cart[id] || {}).note || "" };
  renderMenu(); renderCartBar();
  // If the "Your order" panel is open, refresh it so the qty, line totals
  // and grand total update live (openCart keeps name/phone/note typed so far).
  if (document.querySelector("#placeBtn")) openCart();
}
function setNote(id, note) { if (cart[id]) cart[id].note = note.slice(0, 300); }

// ---------- customer menu ----------
function dishCard(d) {
  const c = cart[d.id];
  const price = d.priceCents === null ? '<span class="ask">Ask us</span>' : `<span class="price">${money(d.priceCents)}</span>`;
  return `<article class="card${d.wide ? " wide" : ""}${d.best ? " best" : ""}">
    ${d.best ? '<span class="badge">★ Best Seller</span>' : ""}
    <img src="${d.img}" alt="${esc(d.name)}" loading="lazy">
    <div class="card-body">
      <h3>${esc(d.name)}</h3>
      <p class="desc">${esc(d.desc)}</p>
      <div class="price-row">${price}
        ${c ? `<span class="qty-row"><button type="button" data-dec="${d.id}" aria-label="Remove one">−</button><b>${c.qty}</b><button type="button" data-inc="${d.id}" aria-label="Add one">+</button></span>`
            : `<button class="add-btn" type="button" data-add="${d.id}">Add · ${d.priceCents === null ? "Ask us" : money(d.priceCents)}</button>`}
      </div>
      ${c ? `<button class="note-link" type="button" data-note="${d.id}">＋ Add note${c.note ? " — “" + esc(c.note) + "”" : ""}</button>
      <input class="note-input" data-noteinput="${d.id}" placeholder="e.g. Less spicy, no onion…" maxlength="300" value="${esc(c.note)}" hidden>` : ""}
    </div></article>`;
}
function renderMenu() {
  if (view !== "menu") return;
  const cat = MENU.categories.find((c) => c.id === filter) || MENU.categories[0];
  const dishes = MENU.dishes.filter((d) => filter === "all" || d.cat === filter);
  const pl = MENU.priceList.filter((d) => filter === "all" || d.cat === filter);
  const heading = filter === "all" ? "Our menu" : cat.label;
  app.innerHTML = `
    <div class="filters">${MENU.categories.map((c) => `<button type="button" data-filter="${c.id}" class="${filter === c.id ? "active" : ""}">${c.label}</button>`).join("")}</div>
    <div class="section-head"><h2>${esc(heading)}</h2><span class="cat-note">${esc(cat.note || "Menu v3 prices")}</span></div>
    <div class="grid">${dishes.map(dishCard).join("")}</div>
    ${pl.length ? `<section class="pricelist"><h2>More from the menu</h2><p class="cat-note">No photo yet — approved prices</p>
      ${pl.map((d) => `<div class="pl-row"><div class="pl-info"><b>${esc(d.name)}</b><p>${esc(d.desc)}</p>
        ${cart[d.id] ? `<input class="note-input" data-noteinput="${d.id}" placeholder="Add a note for this dish…" maxlength="300" value="${esc(cart[d.id].note)}">` : ""}</div>
        <span class="price">${money(d.priceCents)}</span>
        ${cart[d.id] ? `<span class="qty-row"><button type="button" data-dec="${d.id}">−</button><b>${cart[d.id].qty}</b><button type="button" data-inc="${d.id}">+</button></span>`
                     : `<button class="add-btn" type="button" data-add="${d.id}" style="flex:0 0 auto">Add</button>`}
      </div>`).join("")}</section>` : ""}`;
}
function renderCartBar() {
  const n = cartCount();
  cartBar.innerHTML = n ? `<div class="cart-bar"><span><b>${n} item${n > 1 ? "s" : ""}</b> — ${money(cartPricedTotal())}${cartHasAsk() ? " + ask-us item(s)" : ""}</span><button type="button" id="viewCartBtn">View cart &amp; order</button></div>` : "";
  const b = $("#viewCartBtn"); if (b) b.onclick = openCart;
}

// ---------- cart panel / place order ----------
function openCart() {
  // Keep what the customer already typed when the panel re-renders (e.g. after a qty change).
  const prev = {
    name: document.querySelector("#custName") ? document.querySelector("#custName").value : "",
    phone: document.querySelector("#custPhone") ? document.querySelector("#custPhone").value : "",
    note: document.querySelector("#orderNote") ? document.querySelector("#orderNote").value : "",
    type: document.querySelector("#typeDinein.active") ? "dine-in" : "takeaway"
  };
  const lines = Object.entries(cart).map(([id, c]) => {
    const d = byId[id];
    return `<div class="cart-line"><div class="nm"><b>${esc(d.name)}</b> × ${c.qty} — ${d.priceCents === null ? "Ask us" : money(d.priceCents * c.qty)}
      <input class="note-input" data-noteinput="${id}" placeholder="Add a note for this dish…" maxlength="300" value="${esc(c.note)}" style="margin-top:6px"></div>
      <span class="qty-row"><button type="button" data-dec="${id}" aria-label="Remove one">−</button><input class="qty-input" type="number" min="0" max="20" inputmode="numeric" data-qtyinput="${id}" value="${c.qty}" aria-label="Quantity"><button type="button" data-inc="${id}" aria-label="Add one">+</button></span></div>`;
  }).join("");
  panelRoot.innerHTML = `<div class="panel"><div class="panel-inner">
    <h2 class="serif">Your order</h2>${lines}
    <label for="custName">Name *</label><input id="custName" maxlength="80" placeholder="e.g. Minh">
    <label for="custPhone">Phone number *</label><input id="custPhone" type="tel" maxlength="24" placeholder="04xx xxx xxx">
    <label>Order type</label><div class="seg"><button type="button" id="typeTakeaway" class="active">Takeaway</button><button type="button" id="typeDinein">Dine-in</button></div>
    <label for="orderNote">Notes for the kitchen</label><textarea id="orderNote" rows="2" maxlength="500" placeholder="Less spicy, no onion, extra herbs…"></textarea>
    <p><b>Total (priced items): ${money(cartPricedTotal())}</b></p>
    ${cartHasAsk() ? `<div class="warn">Items marked “Ask us” have no price in our menu yet — we will confirm the price when we confirm your order.</div>` : ""}
    <p class="error" id="cartErr" hidden></p>
    <button class="primary" type="button" id="placeBtn">Place order</button>
    <button class="ghost" type="button" id="closeCartBtn">Close</button>
  </div></div>`;
  let orderType = prev.type;
  $("#typeTakeaway").onclick = (e) => { orderType = "takeaway"; e.target.classList.add("active"); $("#typeDinein").classList.remove("active"); };
  $("#typeDinein").onclick = (e) => { orderType = "dine-in"; e.target.classList.add("active"); $("#typeTakeaway").classList.remove("active"); };
  if (orderType === "dine-in") { $("#typeDinein").classList.add("active"); $("#typeTakeaway").classList.remove("active"); }
  if (prev.name) $("#custName").value = prev.name;
  if (prev.phone) $("#custPhone").value = prev.phone;
  if (prev.note) $("#orderNote").value = prev.note;
  $("#closeCartBtn").onclick = () => { panelRoot.innerHTML = ""; };
  $("#placeBtn").onclick = async () => {
    const err = $("#cartErr");
    const name = $("#custName").value.trim(), phone = $("#custPhone").value.trim();
    if (!name || phone.length < 6) { err.textContent = "Please enter your name and a phone number (at least 6 digits)."; err.hidden = false; return; }
    const items = Object.entries(cart).map(([dishId, c]) => ({ dishId, qty: c.qty, note: c.note || "" }));
    try {
      const res = await api("/api/place-order", { method: "POST", body: JSON.stringify({ name, phone, orderType, orderNote: $("#orderNote").value, items }) });
      lastOrder = res; cart = {}; renderMenu(); renderCartBar();
      panelRoot.innerHTML = `<div class="panel"><div class="panel-inner" style="text-align:center">
        <h2 class="serif">Order placed — thank you!</h2>
        <p>Your order code is</p><p class="success-code">${esc(res.code)}</p>
        <p>Total (priced items): <b>${money(res.totalCents)}</b></p>
        <p>Please pay at the counter when you pick up.</p>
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
    $("#pinBack").onclick = () => { location.hash = ""; view = "menu"; renderMenu(); renderCartBar(); };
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
    $("#pickBack").onclick = () => { location.hash = ""; view = "menu"; renderMenu(); renderCartBar(); };
    $("#pickOut").onclick = signOut;
  } else if (view === "board") {
    renderBoard();
  }
}
async function loadOrders() {
  try { const res = await api("/api/list-orders"); orders = res.orders || []; }
  catch (e) { if (String(e.message).includes("sign-in")) signOut(); }
  if (view === "board") renderBoard();
}
function signOut() {
  token = null; sessionStorage.removeItem("bb-shop-token");
  location.hash = ""; view = "menu"; station = null; sessionStorage.removeItem("bb-shop-role");
  renderMenu(); renderCartBar();
}
function statusLabel(s) { return { new: "New", preparing: "Preparing", ready: "Ready", done: "Done", cancelled: "Cancelled" }[s] || s; }
function orderCard(o) {
  const isKitchen = station === "kitchen";
  const items = (o.items || []).map((it) => `
    <div class="dish">${esc(it.dish_name)} × ${it.qty}${!isKitchen && it.price_cents !== null ? ` — ${money(it.price_cents * it.qty)}` : ""}${!isKitchen && it.price_cents === null ? " — Ask us" : ""}</div>
    ${it.note ? `<div class="item-note">📝 ${esc(it.note)}</div>` : ""}`).join("");
  let timer = "";
  if (o.status === "preparing" && o.started_at) timer = `<div>Preparing: <span class="timer" data-timer="${o.started_at}">0:00</span></div>`;
  if ((o.status === "ready" || o.status === "done") && o.ready_at) timer = `<div>Ready in <b>${fmtDur(new Date(o.ready_at) - new Date(o.created_at))}</b> · ordered ${fmtClock(o.created_at)} · ready ${fmtClock(o.ready_at)}</div>`;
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
    <div class="meta"><b>${esc(o.code)}</b><span class="status ${o.status}">${statusLabel(o.status)}</span><span>${o.order_type === "dine-in" ? "Dine-in" : "Takeaway"}</span><span>${fmtClock(o.created_at)}</span></div>
    ${!isKitchen ? `<p><b>${esc(o.customer_name)}</b> · ${esc(o.phone)}</p>` : ""}
    ${items}
    ${o.order_note ? `<div class="order-note"><b>Note:</b> ${esc(o.order_note)}</div>` : ""}
    ${timer}
    ${!isKitchen ? `<p><b>Total: ${money(o.total_cents)}</b>${o.has_ask_items ? " + ask-us item(s) to price" : ""}</p>` : ""}
    <div class="order-actions">${actions.join("")}</div>
  </div>`;
}
function renderBoard() {
  const isKitchen = station === "kitchen";
  const active = orders.filter((o) => ["new", "preparing", "ready"].includes(o.status));
  const newCount = orders.filter((o) => o.status === "new").length;
  const readyCount = orders.filter((o) => o.status === "ready").length;
  const filters = isKitchen
    ? [["all", "All active"], ["new", "New"], ["preparing", "Preparing"], ["ready", "Ready"]]
    : [["all", "All"], ["new", "New"], ["preparing", "Preparing"], ["ready", "Ready"], ["done", "Done"], ["cancelled", "Cancelled"]];
  let list = isKitchen ? active : orders;
  if (boardFilter !== "all") list = list.filter((o) => o.status === boardFilter);
  if (!isKitchen) list = [...list].sort((a, b) => (a.status === "ready" ? -1 : b.status === "ready" ? 1 : 0) - 0 || new Date(b.created_at) - new Date(a.created_at));
  app.innerHTML = `
    <div class="board-head"><h2 class="serif" style="margin:0">${isKitchen ? "🍳 Kitchen" : "🛎️ Front"} <small style="font-family:inherit;font-size:.8rem;color:var(--muted)">${isKitchen ? "Kitchen iPad" : "Front iPad"}</small></h2>
      <span style="flex:1"></span>
      <button type="button" id="switchStation">Switch to ${isKitchen ? "Front" : "Kitchen"}</button>
      <button type="button" id="refreshBtn">Refresh</button>
      <button type="button" id="changePinBtn">Change PIN</button>
      <button type="button" id="signOutBtn">Sign out</button>
      <button type="button" id="boardBack">Back to menu</button></div>
    ${isKitchen && newCount ? `<div class="banner">${newCount} new order${newCount > 1 ? "s" : ""} waiting to start preparing.</div>` : ""}
    ${!isKitchen && readyCount ? `<div class="banner">🛎️ ${readyCount} order${readyCount > 1 ? "s are" : " is"} ready to collect / serve — shown first below.</div>` : ""}
    <div class="filters">${filters.map(([id, label]) => `<button type="button" data-bfilter="${id}" class="${boardFilter === id ? "active" : ""}">${label}</button>`).join("")}</div>
    ${list.length ? list.map(orderCard).join("") : "<p>No orders here yet.</p>"}`;
  $("#switchStation").onclick = () => { station = isKitchen ? "front" : "kitchen"; sessionStorage.setItem("bb-shop-role", station); location.hash = "#shop/" + station; renderBoard(); };
  $("#refreshBtn").onclick = loadOrders;
  $("#signOutBtn").onclick = signOut;
  $("#boardBack").onclick = () => { location.hash = ""; view = "menu"; renderMenu(); renderCartBar(); };
  $("#changePinBtn").onclick = async () => {
    const current = prompt("Current PIN:");
    if (current === null) return;
    const next = prompt("New PIN (4–8 digits):");
    if (next === null) return;
    try { await api("/api/change-pin", { method: "POST", body: JSON.stringify({ currentPin: current, newPin: next }) }); alert("PIN changed. Please sign in again with the new PIN."); signOut(); }
    catch (e) { alert(e.message); }
  };
  app.querySelectorAll("[data-bfilter]").forEach((b) => b.onclick = () => { boardFilter = b.dataset.bfilter; renderBoard(); });
  app.querySelectorAll("[data-move]").forEach((b) => b.onclick = async () => {
    const [id, status] = b.dataset.move.split(":");
    try { await api("/api/update-order-status", { method: "POST", body: JSON.stringify({ orderId: Number(id), status }) }); await loadOrders(); }
    catch (e) { alert(e.message); }
  });
}

// ---------- global events, routing, timers ----------
document.addEventListener("click", (e) => {
  // Tap the dimmed area around an open order sheet to close it.
  if (e.target.classList && e.target.classList.contains("panel")) { panelRoot.innerHTML = ""; return; }
  const t = e.target.closest("[data-add],[data-inc],[data-dec],[data-filter],[data-note]");
  if (!t) return;
  if (t.dataset.add) setQty(t.dataset.add, (cart[t.dataset.add]?.qty || 0) + 1);
  if (t.dataset.inc) setQty(t.dataset.inc, (cart[t.dataset.inc]?.qty || 0) + 1);
  if (t.dataset.dec) setQty(t.dataset.dec, (cart[t.dataset.dec]?.qty || 0) - 1);
  if (t.dataset.filter) { filter = t.dataset.filter; renderMenu(); }
  if (t.dataset.note) {
    const input = document.querySelector(`[data-noteinput="${t.dataset.note}"]`);
    if (input) { input.hidden = false; input.focus(); }
  }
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
  else if (view !== "menu") { view = "menu"; renderMenu(); renderCartBar(); }
});
setInterval(() => { // live Preparing timers (1s) + board auto-refresh (15s)
  document.querySelectorAll("[data-timer]").forEach((el) => { el.textContent = fmtDur(Date.now() - new Date(el.dataset.timer)); });
}, 1000);
setInterval(() => { if (view === "board" && token) loadOrders(); }, 15000);

// Theme toggle
const themeBtn = $("#themeBtn");
function applyTheme() {
  const dark = localStorage.getItem("bb-theme") === "dark";
  document.documentElement.dataset.theme = dark ? "dark" : "";
  themeBtn.textContent = dark ? "☀️ Light" : "🌙 Dark";
}
themeBtn.onclick = () => { localStorage.setItem("bb-theme", localStorage.getItem("bb-theme") === "dark" ? "light" : "dark"); applyTheme(); };
applyTheme();

// ---------- init ----------
(async function init() {
  try {
    const res = await fetch("/api/health");
    const data = await res.json().catch(() => ({}));
    demo = !data.configured;
  } catch { demo = true; }
  $("#demoBanner").hidden = !demo;
  if (location.hash.startsWith("#shop") || location.search.includes("shop=")) goShop();
  else { renderMenu(); renderCartBar(); }
})();
