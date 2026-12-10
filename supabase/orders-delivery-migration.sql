-- Basil and Broth — orders: delivery + scheduled pickup/delivery.
-- Run in Supabase Dashboard -> SQL Editor -> New query, BEFORE deploying the
-- updated ordering code (api/place-order.js etc.). Safe to run twice.
--
-- What it does:
--   1. Allows order_type 'delivery' (was only takeaway / dine-in).
--   2. Adds scheduled_at (ASAP = null; scheduled = the pickup/delivery time
--      the customer picked) and delivery_address (delivery orders only).

alter table public.orders
  drop constraint if exists orders_order_type_check;
alter table public.orders
  add constraint orders_order_type_check
  check (order_type in ('takeaway', 'dine-in', 'delivery'));

alter table public.orders
  add column if not exists scheduled_at timestamptz;
alter table public.orders
  add column if not exists delivery_address text not null default '';

create index if not exists idx_orders_scheduled_at on public.orders (scheduled_at);
