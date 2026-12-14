-- ev_profiles aligned with the documentation ERD:
--   id SERIAL, user_id NULL for predefined (global) models, brand_model,
--   battery_capacity_kwh, base_consumption_kwh_100km, max_charge_power_kw, connector_type.
-- The table was empty, so it is recreated. saved_trips.ev_profile_id becomes INT (ERD);
-- saved_trips was empty too.
begin;

alter table saved_trips drop constraint if exists saved_trips_ev_profile_id_fkey;
drop table if exists ev_profiles;

create table ev_profiles (
  id serial primary key,
  user_id uuid references users(id) on delete cascade, -- NULL = predefined model
  brand_model text not null,
  battery_capacity_kwh numeric not null check (battery_capacity_kwh > 0),
  base_consumption_kwh_100km numeric not null check (base_consumption_kwh_100km > 0),
  max_charge_power_kw int not null check (max_charge_power_kw > 0),
  connector_type text not null check (connector_type in ('CCS2', 'Type 2', 'CHAdeMO'))
);
create index if not exists ev_profiles_user_id_idx on ev_profiles (user_id);
alter table ev_profiles enable row level security;

alter table saved_trips alter column ev_profile_id type int using null;
alter table saved_trips
  add constraint saved_trips_ev_profile_id_fkey
  foreign key (ev_profile_id) references ev_profiles(id) on delete set null;

commit;
