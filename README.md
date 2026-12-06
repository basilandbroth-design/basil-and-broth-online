# Basil and Broth — Order Online (standalone copy)

A standalone copy of the Muse ordering app **"Basil and Broth – App Đặt Món"**,
ready to deploy free on **Vercel + Supabase** so customers can order from home.

> Nothing here is deployed yet. No domain was bought, no Vercel/Supabase
> account was created, no public link exists. This folder is the prepared code.

## What is ready

- **Customer menu** — 15 dishes, menu v3 prices, exact English names and
  descriptions from the Muse app (verified by inspection):
  - Phở: Rare Beef Phở $18 ★ Best Seller, Special Beef Phở $20, Chicken Phở $17, Vegetarian Phở $16
  - Starters: Fresh Rice Paper Rolls $9, Crispy Net Spring Rolls $10
  - Vermicelli: Vermicelli with Grilled Pork & Spring Rolls $22 ★ Best Seller,
    Vermicelli with Grilled Chicken $21, Vermicelli with Grilled Pork Chop $21,
    Vermicelli with Grilled Chicken & Pork Chop — **Ask us** (no price in menu v3 yet)
  - Rice & Mains: Beef Fried Rice $20, Prawn Fried Rice $22, Shaking Beef $21.50 ★ Best Seller,
    Grilled Pork Chop Rice $19, Pork Banh Mi $12
  - 10 real dish photos (cropped from Van's Viet Munchies screenshots — Safari
    bar and shop overlay removed). The 4 dishes with no photo yet stay as
    price-list rows, exactly as in the Muse app. No dish photo was invented.
  - `com-chien.jpg` is shared by both fried rices; `combo-goi-cuon-bun-ga.jpg`
    is the hero image and the Fresh Rice Paper Rolls photo (same as the original).
- **Cart + place order** — quantity steppers, per-item notes (max 300 chars),
  name (required), phone (required, ≥6 chars), Takeaway/Dine-in toggle,
  whole-order note (max 500 chars), priced total + Ask-us warning, order code
  (BB-001…), "Please pay at the counter when you pick up".
  **Totals are recomputed server-side** from `api/_lib.js` — a customer cannot
  change a price by editing the browser.
- **Shop** — small "🔒 Shop" link in the header + "Staff only · Shop sign-in"
  in the footer, `#shop`, `#shop/kitchen`, `#shop/front` (and `?shop=1` /
  `?shop=kitchen` / `?shop=front`). PIN-gated, **default PIN 2580** — change it
  on first sign-in (Change PIN in the board). One shared order store, 15s
  auto-refresh, session token in sessionStorage (12h).
  - **🍳 Kitchen iPad:** active orders only, large dish/note type, no customer
    name, no phone, no prices/totals, live Preparing timer ticking every
    second, "Ready in m:ss" (order → ready), only Start preparing / Mark ready.
  - **🛎️ Front iPad:** all statuses, customer name · phone · total, Ready
    orders first, only Mark collected/served, plus Cancel / Reopen.
  - Statuses: New → Preparing → Ready → Done / Cancelled. Server enforces the
    allowed moves and stamps `started_at` / `ready_at`.
- **Demo mode** — if Supabase is not configured, the site still works with
  orders saved in the browser's localStorage only, and shows a yellow banner
  saying so. Useful for testing the layout before going live. Demo orders do
  NOT reach the shop iPads.
- Brand: sage `#59634C`, cream `#E9E3D1`, terracotta `#8C5B4B`,
  gold `#D9A441`, brown `#3C1F0D`; Playfair Display + Be Vietnam Pro;
  light/dark toggle. First load ≈ 3.6 MB (mostly the 10 photos).

## Folder layout

```
public/            static site: index.html, styles.css, app.js, menu.js, images/
api/               Vercel serverless functions (Node): _lib.js (menu authority,
                   Supabase client, PIN + token helpers), health.js,
                   place-order.js, shop-login.js, list-orders.js,
                   update-order-status.js, change-pin.js
supabase/schema.sql  orders + order_items + shop_settings, RLS on, no anon policies
package.json  vercel.json  .env.example  .gitignore
```

## Deploy free — exact steps Van / Ku still need to do

### 1. Supabase (free tier) — about 10 minutes
1. Go to https://supabase.com → create a free account → **New project**
   (name `basil-and-broth`, any region close to Sydney, set a database password
   and keep it somewhere safe).
2. In the project: **SQL Editor → New query** → paste the whole contents of
   `supabase/schema.sql` → **Run**. Check it says success, no errors.
3. **Settings → API**: copy the **Project URL** and the **service_role key**
   (labelled "secret" — never share it, never put it in the browser).

### 2. Vercel (free tier) — about 10 minutes
1. Put this folder in a GitHub repo (or run `vercel` from this folder and
   follow the prompts; the Vercel CLI is already installed on this machine).
2. In Vercel: **Add New → Project → Import** the repo. Framework preset:
   **Other** (no build step — the site is static files + serverless functions).
3. **Settings → Environment Variables**, add all four (same values as
   `.env.example`):
   - `SUPABASE_URL` — from step 1.3
   - `SUPABASE_SERVICE_ROLE_KEY` — from step 1.3
   - `SHOP_PIN` — `2580` to start (change it in the app after first sign-in)
   - `SHOP_SESSION_SECRET` — a long random string; generate with
     `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
4. **Deploy**. Vercel gives a free link like
   `https://basil-and-broth.vercel.app`. Open it on a phone, place a test
   order, then open `#shop`, sign in with PIN 2580, pick Kitchen, and check
   the order appears. Delete the test order (Cancel) afterwards.

### 3. Test checklist before telling customers
- [ ] Customer: add dishes, add a per-item note, place an order → order code BB-001 appears.
- [ ] Kitchen iPad (`#shop/kitchen`, PIN 2580): order appears, dish + note in large type, Start preparing → timer ticks, Mark ready → "Ready in m:ss".
- [ ] Front iPad (`#shop/front`): name/phone/total visible, Ready order first, Mark collected/served works.
- [ ] Customer menu has NO shop board button and no way to see other customers' orders.
- [ ] Change the shop PIN from 2580 to Van's own PIN.
- [ ] Make a QR code from the Vercel link for the tables.

### 4. Domain later (optional, ~$12–20/year)
1. Buy `basilandbroth.com` (Namecheap ~$12.08 first year, renewal ~$19.98;
   Cloudflare ~$10.46/year at cost).
2. In Vercel: **Settings → Domains → Add** `basilandbroth.com` and follow the
   DNS instructions (add the A / CNAME records Vercel shows at the domain
   registrar). No rebuild is needed; the same deployment serves the domain.
3. Re-make the QR code to point at `https://basilandbroth.com`.

## Gaps and risks — read before going live

1. **Not tested against a real Supabase project.** The code was syntax-checked
   (`node --check`) and the static site was served and fetched locally, but
   no live Supabase/Vercel deployment was made in this task, so the first
   deploy may surface a config mistake (wrong env var, SQL error). Follow the
   test checklist above; the yellow demo banner tells you immediately if the
   backend is not connected.
2. **Taptouch is NOT connected.** Taptouch has no public API (its only
   auto-inflow is its own Delivery Hub partners: Uber Eats, DoorDash,
   Hungry Panda, Google Food Ordering). Orders from this app do NOT flow into
   Taptouch or print automatically — staff must enter them into Taptouch like
   a phone order, as agreed. Do not promise customers or staff otherwise.
3. **PIN, not full accounts.** The shop board is protected by one shared PIN
   (2580 by default). Anyone who knows the PIN can read customer names/phones
   and change orders. Change the PIN, do not share it with customers, and do
   not put the PIN in the QR code or menu.
4. **Service-role key = full database access.** It lives only in Vercel env
   vars and is used only by `/api/*`. Never paste it into the frontend, a
   chat message, or a public repo.
5. **Photos are screenshots, not new food photos.** The 10 dish photos are
   cropped phone screenshots from Viet Munchies (Gregory Hills). They are
   Van's approved reference photos, but when Van shoots proper menu photos
   with the new lighting/tripod kit, replace the files in `public/images/`
   (same filenames) and redeploy. The 4 photo-less dishes stay photo-less
   until real photos are supplied — do not use stock/AI food photos for them.
6. **"Ask us" dish has no price.** Vermicelli with Grilled Chicken & Pork
   Chop is excluded from totals until Van confirms a price. The confirmation
   screen tells the customer the price will be confirmed with the order.
7. **No payment.** Customers pay at the counter on pickup, as in the Muse app.
   Adding card payments needs Stripe (and a new backend step) — not included.
8. **Free-tier limits.** Vercel Hobby + Supabase Free are enough for a soft
   opening. If orders/traffic grow a lot, Supabase may ask for the $25/mo
   Pro plan; nothing in the code needs to change for that.
