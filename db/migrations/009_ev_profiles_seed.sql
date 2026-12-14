-- Predefined EV models (user_id NULL), visible to everyone. Idempotent.
-- Approximate real-world values: usable battery, mixed consumption, peak DC charging power.
insert into ev_profiles (user_id, brand_model, battery_capacity_kwh, base_consumption_kwh_100km, max_charge_power_kw, connector_type)
select null, v.brand_model, v.battery, v.consumption, v.power, v.connector
from (values
  ('Tesla Model 3 Long Range', 75,   15.5, 250, 'CCS2'),
  ('Volkswagen ID.3 Pro',      58,   16.0, 120, 'CCS2'),
  ('Skoda Enyaq 80',           77,   17.5, 135, 'CCS2'),
  ('Hyundai Kona Electric',    64,   15.0,  77, 'CCS2'),
  ('Renault Zoe R135',         52,   17.5,  50, 'CCS2'),
  ('Dacia Spring',             26.8, 14.5,  30, 'CCS2'),
  ('Nissan Leaf',              40,   17.0,  50, 'CHAdeMO')
) as v(brand_model, battery, consumption, power, connector)
where not exists (
  select 1 from ev_profiles e where e.user_id is null and e.brand_model = v.brand_model
);
