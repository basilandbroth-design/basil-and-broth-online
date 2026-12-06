-- Basil and Broth — Supabase schema
-- Run once in Supabase Dashboard -> SQL Editor -> New query.
-- The menu itself lives in code (public/menu.js + api/_lib.js, menu v3 prices);
-- the database only stores orders. Orders start EMPTY.
--
-- Security model: Row Level Security is ON and NO policies are created, so
-- the anon key cannot read or write anything. All access goes through the
-- Vercel API routes (/api/*) using the SERVICE ROLE key, which is never
-- exposed to the browser. Shop PIN checks happen server-side in the API.

create table if not exists public.orders (
  id bigint generated always as identity primary key,
  code text unique,
  customer_name text not null,
  phone text not null,
  order_type text not null default 'takeaway' check (order_type in ('takeaway', 'dine-in')),
  order_note text not null default '',
  status text not null default 'new'
    check (status in ('new', 'preparing', 'ready', 'done', 'cancelled')),
  total_cents integer not null default 0,
  has_ask_items boolean not null default false,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  ready_at timestamptz
);

create table if not exists public.order_items (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.orders (id) on delete cascade,
  dish_id text not null,
  dish_name text not null,
  qty integer not null default 1 check (qty > 0),
  price_cents integer, -- null = "Ask us" (no price in menu v3 yet)
  note text not null default '',
  created_at timestamptz not null default now()
);

-- Optional: stores a changed shop PIN hash (sha256 of pin + SHOP_SESSION_SECRET).
-- Empty table = use the SHOP_PIN env var (default 2580). One row, id = 1.
create table if not exists public.shop_settings (
  id integer primary key,
  pin_hash text not null,
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_created_at on public.orders (created_at desc);
create index if not exists idx_orders_status on public.orders (status);
create index if not exists idx_order_items_order_id on public.order_items (order_id);

alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.shop_settings enable row level security;
-- No policies on purpose: anon has no access. Service role bypasses RLS.
-- The service_role key still needs table privileges (in this project the
-- default grants were missing, which caused "permission denied for table
-- orders" / 42501 on every save until these GRANTs were run):
grant usage, select on all sequences in schema public to service_role;
grant select, insert, update on public.orders to service_role;
grant select, insert on public.order_items to service_role;
grant select, insert, update on public.shop_settings to service_role;
