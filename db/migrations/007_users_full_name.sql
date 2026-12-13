-- users.full_name, as in the documentation ERD (mandatory field).
-- NOT NULL without a default works because the table was empty when this ran.
alter table users add column if not exists full_name text not null;
