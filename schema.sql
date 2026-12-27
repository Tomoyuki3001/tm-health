-- Each visitor gets a clinic of their own, filled with made-up people.
create table if not exists clinics (
  id uuid primary key default gen_random_uuid(),
  tz text not null,
  created_at timestamptz not null default now()
);

create table if not exists doctors (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics on delete cascade,
  name text not null,
  specialty text not null,
  years int not null,
  address text not null,
  fee int not null,
  opens time not null default '09:00',
  closes time not null default '17:00',
  days int[] not null default '{1,2,3,4,5}', -- 1 is Monday
  status text not null default 'pending' check (status in ('pending', 'approved', 'blocked')),
  you boolean not null default false, -- the doctor that the visitor plays
  check (closes > opens),
  unique (clinic_id, id)
);

create table if not exists patients (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics on delete cascade,
  name text not null,
  you boolean not null default false,
  unique (clinic_id, id)
);

create table if not exists appointments (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null,
  doctor_id uuid not null,
  patient_id uuid not null,
  starts_at timestamptz not null,
  reason text not null check (length(reason) between 1 and 200),
  status text not null default 'requested' check (status in ('requested', 'approved', 'declined', 'canceled')),
  -- Both must belong to the same clinic as the appointment.
  foreign key (clinic_id, doctor_id) references doctors (clinic_id, id) on delete cascade,
  foreign key (clinic_id, patient_id) references patients (clinic_id, id) on delete cascade
);

-- The database itself refuses a second booking, even when two arrive at once.
create unique index if not exists doctor_is_free on appointments (doctor_id, starts_at)
  where status in ('requested', 'approved');
create unique index if not exists patient_is_free on appointments (patient_id, starts_at)
  where status in ('requested', 'approved');
create index if not exists appointments_of_clinic on appointments (clinic_id);

-- The only place that decides which times a doctor offers on a day.
create or replace function slots(d doctors, tz text, day date) returns setof timestamptz
language sql stable as $$
  select local at time zone tz
  from generate_series(day + d.opens, day + d.closes - interval '30 minutes', interval '30 minutes') local
  where extract(isodow from day)::int = any (d.days)
    and local::time not in ('12:00', '12:30') -- lunch
$$;
