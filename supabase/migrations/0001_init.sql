-- RiderSaib Lite Initial Schema
-- Note: RLS is intentionally disabled for this demo prototype because auth uses
-- mock OTP signed via httpOnly cookie (jose) rather than Supabase Auth JWTs.
-- All mutating requests go through Zod-validated Next.js server routes using
-- the server-only SUPABASE_SERVICE_ROLE_KEY.

create extension if not exists pgcrypto;

create type user_role as enum ('rider', 'store_manager');
create type report_type as enum ('wait_time', 'traffic', 'high_demand', 'other');
create type delivery_app as enum ('swiggy', 'zomato', 'zepto', 'blinkit', 'rapido', 'other');
create type shift_status as enum ('open', 'filled', 'cancelled', 'completed');
create type shift_response_status as enum ('invited', 'accepted', 'declined');

create table zones (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  city text not null default 'Bengaluru',
  lat double precision not null,
  lng double precision not null
);

create table users (
  id uuid primary key default gen_random_uuid(),
  role user_role not null,
  name text not null,
  phone text not null unique,
  zone_id uuid not null references zones(id) on delete restrict,
  rating numeric(3, 2) not null default 4.50 check (rating >= 0 and rating <= 5),
  tenure_months integer not null default 1 check (tenure_months >= 0),
  verified boolean not null default false,
  available boolean not null default true,
  created_at timestamptz not null default now()
);

create table restaurants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  zone_id uuid not null references zones(id) on delete cascade,
  lat double precision not null,
  lng double precision not null
);

create table stores (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  brand text not null,
  zone_id uuid not null references zones(id) on delete cascade,
  lat double precision not null,
  lng double precision not null,
  manager_id uuid references users(id) on delete set null
);

create table zone_reports (
  id uuid primary key default gen_random_uuid(),
  zone_id uuid not null references zones(id) on delete cascade,
  restaurant_id uuid references restaurants(id) on delete set null,
  rider_id uuid not null references users(id) on delete cascade,
  type report_type not null,
  value_minutes integer check (value_minutes is null or value_minutes >= 0),
  note text not null default '',
  created_at timestamptz not null default now()
);

create table wait_logs (
  id uuid primary key default gen_random_uuid(),
  rider_id uuid not null references users(id) on delete cascade,
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  app delivery_app not null default 'swiggy',
  arrived_at timestamptz not null,
  picked_up_at timestamptz not null,
  wait_minutes integer not null check (wait_minutes >= 0)
);

create table orders_log (
  id uuid primary key default gen_random_uuid(),
  rider_id uuid not null references users(id) on delete cascade,
  app delivery_app not null,
  pickup text not null,
  drop text not null,
  distance_km numeric(6, 2) not null check (distance_km > 0),
  payout_inr numeric(8, 2) not null check (payout_inr >= 0),
  wait_minutes integer not null default 0 check (wait_minutes >= 0),
  created_at timestamptz not null default now()
);

create table shift_requests (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores(id) on delete cascade,
  zone_id uuid not null references zones(id) on delete cascade,
  riders_needed integer not null check (riders_needed > 0),
  start_time timestamptz not null,
  end_time timestamptz not null,
  hourly_rate_inr integer not null check (hourly_rate_inr > 0),
  status shift_status not null default 'open',
  created_at timestamptz not null default now(),
  check (end_time > start_time)
);

create table shift_responses (
  id uuid primary key default gen_random_uuid(),
  shift_request_id uuid not null references shift_requests(id) on delete cascade,
  rider_id uuid not null references users(id) on delete cascade,
  status shift_response_status not null default 'invited',
  responded_at timestamptz,
  unique (shift_request_id, rider_id)
);

-- Indexes
create index idx_users_pool on users (zone_id, role, available, rating desc, tenure_months desc);
create index idx_restaurants_zone on restaurants (zone_id);
create index idx_stores_manager on stores (manager_id);
create index idx_zone_reports_zone_created on zone_reports (zone_id, created_at desc);
create index idx_zone_reports_rest_created on zone_reports (restaurant_id, created_at desc);
create index idx_wait_logs_rider_arrived on wait_logs (rider_id, arrived_at desc);
create index idx_orders_log_rider_created on orders_log (rider_id, created_at desc);
create index idx_shift_requests_zone_status on shift_requests (zone_id, status, created_at desc);
create index idx_shift_responses_rider_status on shift_responses (rider_id, status);
create index idx_shift_responses_shift on shift_responses (shift_request_id, status);

-- Disable RLS for demo prototype
alter table zones disable row level security;
alter table users disable row level security;
alter table restaurants disable row level security;
alter table stores disable row level security;
alter table zone_reports disable row level security;
alter table wait_logs disable row level security;
alter table orders_log disable row level security;
alter table shift_requests disable row level security;
alter table shift_responses disable row level security;

-- Enable Supabase Realtime
alter table shift_requests replica identity full;
alter table shift_responses replica identity full;
alter publication supabase_realtime add table zone_reports, shift_requests, shift_responses;
