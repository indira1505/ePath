create table if not exists ev_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  name text not null,
  battery_kwh numeric not null,
  consumption_kwh_100km numeric not null,
  initial_soc numeric not null default 100,
  min_arrival_soc numeric not null default 10,
  created_at timestamptz not null default now()
);
alter table ev_profiles enable row level security;
