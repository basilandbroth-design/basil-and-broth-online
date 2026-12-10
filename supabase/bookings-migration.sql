-- Basil and Broth — bookings table (table reservations, OpenTable-style flow).
-- Run in Supabase Dashboard -> SQL Editor -> New query, BEFORE deploying the
-- booking code (api/place-booking.js etc.). Safe to run twice (IF NOT EXISTS).
--
-- Security model: same as orders — RLS ON, no policies, so the anon key
-- cannot read or write anything. All access goes through the Vercel API
-- routes (/api/*) using the SERVICE ROLE key, which is never exposed.

create table if not exists public.bookings (
  id bigint generated always as identity primary key,
  code text unique, -- BK-001, filled in by api/place-booking after insert
  first_name text not null,
  last_name text not null default '',
  phone text not null,
  email text not null,
  booking_date date not null,
  booking_time time not null, -- 30-min grid: lunch 11:00-14:30, dinner 17:00-21:00
  guests integer not null default 2 check (guests >= 1 and guests <= 12),
  seating text not null default 'standard' check (seating in ('standard', 'outdoor')),
  occasion text not null default '',
  special_request text not null default '',
  sms_updates boolean not null default false,
  status text not null default 'new'
    check (status in ('new', 'confirmed', 'seated', 'done', 'cancelled')),
  created_at timestamptz not null default now()
);

create index if not exists idx_bookings_date_time on public.bookings (booking_date, booking_time);
create index if not exists idx_bookings_status on public.bookings (status);

alter table public.bookings enable row level security;
-- No policies on purpose: anon has no access. Service role bypasses RLS.
grant usage, select on all sequences in schema public to service_role;
grant select, insert, update on public.bookings to service_role;
