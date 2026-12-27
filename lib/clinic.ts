import { db } from "./db.ts";

export type Doctor = {
  id: string;
  name: string;
  specialty: string;
  years: number;
  address: string;
  fee: number;
  opens: string;
  closes: string;
  days: number[];
  status: "pending" | "approved" | "blocked";
};

export type Appointment = {
  id: string;
  starts_at: Date;
  reason: string;
  status: "requested" | "approved" | "declined" | "canceled";
  doctor: string;
  specialty: string;
  patient: string;
};

/** Patients can book from today to this many days ahead. */
export const DAYS_AHEAD = 6;

const DOCTOR = `d.id, d.name, d.specialty, d.years, d.address, d.fee, d.days, d.status,
  to_char(d.opens, 'HH24:MI') opens, to_char(d.closes, 'HH24:MI') closes`;
const APPOINTMENT = `select a.id, a.starts_at, a.reason, a.status, d.name doctor, d.specialty, p.name patient
  from appointments a join doctors d on d.id = a.doctor_id join patients p on p.id = a.patient_id`;
const FREE = `s.at > now() and not exists (
  select from appointments a where a.doctor_id = d.id and a.starts_at = s.at and a.status in ('requested', 'approved'))`;

async function rows<T>(sql: string, values: unknown[]): Promise<T[]> {
  return (await db.query(sql, values)).rows as T[];
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
export const isId = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

export async function findClinic(id: string): Promise<{ id: string; tz: string; today: string } | undefined> {
  if (!isId(id)) return undefined;
  return (
    await rows<{ id: string; tz: string; today: string }>(
      "select id, tz, (now() at time zone tz)::date::text today from clinics where id = $1",
      [id],
    )
  )[0];
}

/** Doctors that patients can book, with the next free time of each. */
export function listDoctors(clinic: string) {
  return rows<Doctor & { next: Date | null }>(
    `select ${DOCTOR}, (
       select min(s.at) from generate_series(0, ${DAYS_AHEAD}) n,
         slots(d, c.tz, (now() at time zone c.tz)::date + n) s(at)
       where ${FREE}) next
     from doctors d join clinics c on c.id = d.clinic_id
     where c.id = $1 and d.status = 'approved' order by next nulls last, d.name`,
    [clinic],
  );
}

export async function getDoctor(clinic: string, id: string): Promise<Doctor | undefined> {
  if (!isId(id)) return undefined;
  return (
    await rows<Doctor>(
      `select ${DOCTOR} from doctors d where clinic_id = $1 and id = $2 and status = 'approved'`,
      [clinic, id],
    )
  )[0];
}

/** The free times of a doctor on each of the days that can be booked. */
export function listFreeTimes(clinic: string, doctor: string) {
  return rows<{ day: string; times: Date[] }>(
    `select x.day::text, array(select s.at from slots(d, c.tz, x.day) s(at) where ${FREE} order by 1) times
     from doctors d join clinics c on c.id = d.clinic_id,
       lateral (select (now() at time zone c.tz)::date + n from generate_series(0, ${DAYS_AHEAD}) n) x(day)
     where c.id = $1 and d.id = $2 and d.status = 'approved' order by x.day`,
    [clinic, doctor],
  );
}

export type BookingResult = "booked" | "taken" | "busy" | "invalid";

export async function book(clinic: string, doctor: string, at: string, reason: string): Promise<BookingResult> {
  const time = new Date(at);
  const why = reason.trim();
  if (!isId(doctor) || Number.isNaN(time.getTime()) || !why || why.length > 200) return "invalid";
  try {
    const booked = await rows(
      `insert into appointments (clinic_id, doctor_id, patient_id, starts_at, reason)
       select c.id, d.id, p.id, s.at, $4
       from clinics c
         join doctors d on d.clinic_id = c.id and d.id = $2 and d.status = 'approved'
         join patients p on p.clinic_id = c.id and p.you,
         slots(d, c.tz, ($3::timestamptz at time zone c.tz)::date) s(at)
       where c.id = $1 and s.at = $3 and s.at > now()
         and (s.at at time zone c.tz)::date <= (now() at time zone c.tz)::date + ${DAYS_AHEAD}
       returning id`,
      [clinic, doctor, time.toISOString(), why],
    );
    return booked.length ? "booked" : "invalid";
  } catch (error) {
    const { code, constraint } = error as { code?: string; constraint?: string };
    if (code !== "23505") throw error;
    return constraint === "patient_is_free" ? "busy" : "taken";
  }
}

export function listMine(clinic: string) {
  return rows<Appointment>(`${APPOINTMENT} where a.clinic_id = $1 and p.you order by a.starts_at`, [clinic]);
}

export async function cancel(clinic: string, id: string): Promise<boolean> {
  if (!isId(id)) return false;
  const done = await rows(
    `update appointments a set status = 'canceled' from patients p
     where a.clinic_id = $1 and a.id = $2 and p.id = a.patient_id and p.you
       and a.status in ('requested', 'approved') and a.starts_at > now() returning a.id`,
    [clinic, id],
  );
  return done.length > 0;
}

/** The doctor that the visitor plays. */
export async function getMyself(clinic: string): Promise<Doctor> {
  const [doctor] = await rows<Doctor>(`select ${DOCTOR} from doctors d where clinic_id = $1 and you`, [clinic]);
  if (!doctor) throw new Error("This clinic has no doctor to play");
  return doctor;
}

/** Today's times, each with its appointment when there is one. */
export async function listToday(clinic: string) {
  const where = "d.clinic_id = $1 and d.you";
  const today = "(now() at time zone c.tz)::date";
  const [times, booked] = await Promise.all([
    rows<{ at: Date }>(
      `select s.at from doctors d join clinics c on c.id = d.clinic_id, slots(d, c.tz, ${today}) s(at) where ${where}`,
      [clinic],
    ),
    rows<Appointment>(
      `${APPOINTMENT} join clinics c on c.id = a.clinic_id
       where ${where} and a.status in ('requested', 'approved') and (a.starts_at at time zone c.tz)::date = ${today}`,
      [clinic],
    ),
  ]);
  // Appointments made before the hours changed still count.
  const all = new Set([...times.map(({ at }) => at.getTime()), ...booked.map((a) => a.starts_at.getTime())]);
  return [...all]
    .sort((a, b) => a - b)
    .map((at) => ({ at: new Date(at), appointment: booked.find((a) => a.starts_at.getTime() === at) }));
}

export function listRequests(clinic: string) {
  return rows<Appointment>(
    `${APPOINTMENT} where a.clinic_id = $1 and d.you and a.status = 'requested' and a.starts_at > now() order by a.starts_at`,
    [clinic],
  );
}

export async function answer(clinic: string, id: string, status: "approved" | "declined"): Promise<boolean> {
  if (!isId(id)) return false;
  const done = await rows(
    `update appointments a set status = $3 from doctors d
     where a.clinic_id = $1 and a.id = $2 and d.id = a.doctor_id and d.you
       and a.status = 'requested' and a.starts_at > now() returning a.id`,
    [clinic, id, status],
  );
  return done.length > 0;
}

export async function setHours(clinic: string, opens: string, closes: string, days: number[]): Promise<boolean> {
  const time = /^([01]\d|2[0-3]):[03]0$/;
  if (!time.test(opens) || !time.test(closes) || opens >= closes) return false;
  if (!days.every((day) => Number.isInteger(day) && day >= 1 && day <= 7)) return false;
  await rows("update doctors set opens = $2, closes = $3, days = $4 where clinic_id = $1 and you", [
    clinic, opens, closes, [...new Set(days)].sort(),
  ]);
  return true;
}

export function listAllDoctors(clinic: string) {
  return rows<Doctor & { upcoming: number }>(
    `select ${DOCTOR}, (select count(*)::int from appointments a
       where a.doctor_id = d.id and a.status in ('requested', 'approved') and a.starts_at > now()) upcoming
     from doctors d where clinic_id = $1 order by d.status = 'pending' desc, d.name`,
    [clinic],
  );
}

/** Blocking a doctor also cancels the appointments still to come. */
export async function setDoctorStatus(clinic: string, id: string, status: "approved" | "blocked"): Promise<boolean> {
  if (!isId(id)) return false;
  const done = await rows(
    `with changed as (
       update doctors set status = $3 where clinic_id = $1 and id = $2 returning id
     ), canceled as (
       update appointments a set status = 'canceled' from changed
       where $3 = 'blocked' and a.doctor_id = changed.id and a.status in ('requested', 'approved') and a.starts_at > now()
     )
     select id from changed`,
    [clinic, id, status],
  );
  return done.length > 0;
}
