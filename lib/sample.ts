import { db } from "./db.ts";

const everyDay = [1, 2, 3, 4, 5, 6, 7];

// Everyone here is made up.
const doctors = [
  { name: "Maya Chen", specialty: "Family medicine", years: 12, address: "200 Example St", fee: 80, days: everyDay, status: "approved", you: true },
  { name: "Luis Ortega", specialty: "Dermatology", years: 8, address: "48 Sample Ave", fee: 120, days: [2, 3, 4, 5, 6], status: "approved" },
  { name: "Hannah Weiss", specialty: "Pediatrics", years: 15, address: "15 Placeholder Rd", fee: 90, days: [1, 3, 5, 7], status: "approved", opens: "10:00" },
  { name: "Omar Haddad", specialty: "Family medicine", years: 5, address: "200 Example St", fee: 70, days: [1, 2, 4, 6], status: "approved", closes: "15:00" },
  { name: "Nina Kowalski", specialty: "Dermatology", years: 3, address: "7 Demo Ln", fee: 85, days: [1, 2, 3, 4, 5], status: "pending" },
];
const patients = ["Alex Kim", "Priya Shah", "Sam Rivera", "Jordan Lee", "Emma Novak", "Tomas Silva", "Grace Park"];

// Dr. Chen's appointments: patient, days from today, time, reason, status.
const appointments = [
  ["Priya Shah", 0, "09:00", "Follow-up", "approved"],
  ["Emma Novak", 0, "09:30", "Yearly checkup", "approved"],
  ["Sam Rivera", 0, "10:30", "Knee pain", "approved"],
  ["Jordan Lee", 0, "13:30", "Vaccination", "approved"],
  ["Grace Park", 0, "15:00", "Sore throat", "approved"],
  ["Tomas Silva", 0, "16:30", "Yearly checkup", "requested"],
  ["Alex Kim", 1, "10:00", "Yearly checkup", "approved"],
  ["Emma Novak", 1, "14:00", "Back pain", "requested"],
  ["Grace Park", 2, "09:30", "Headaches", "requested"],
];

/** Makes a clinic for one visitor, and clears away the old ones. */
export async function createClinic(tz: string): Promise<string> {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
  } catch {
    tz = "America/Vancouver";
  }
  const client = await db.connect();
  try {
    await client.query("begin");
    await client.query("delete from clinics where created_at < now() - interval '7 days'");
    const { rows } = await client.query("insert into clinics (tz) values ($1) returning id", [tz]);
    const id: string = rows[0].id;
    await client.query(
      `insert into doctors (clinic_id, name, specialty, years, address, fee, opens, closes, days, status, you)
       select $1, name, specialty, years, address, fee, coalesce(opens, '09:00'), coalesce(closes, '17:00'), days, status, coalesce(you, false)
       from json_populate_recordset(null::doctors, $2)`,
      [id, JSON.stringify(doctors)],
    );
    await client.query(
      "insert into patients (clinic_id, name, you) select $1, name, name = 'Alex Kim' from unnest($2::text[]) name",
      [id, patients],
    );
    await client.query(
      `insert into appointments (clinic_id, doctor_id, patient_id, starts_at, reason, status)
       select c.id, d.id, p.id, ((now() at time zone c.tz)::date + (x->>1)::int + (x->>2)::time) at time zone c.tz, x->>3, x->>4
       from json_array_elements($2::json) x
         join clinics c on c.id = $1
         join doctors d on d.clinic_id = c.id and d.you
         join patients p on p.clinic_id = c.id and p.name = x->>0`,
      [id, JSON.stringify(appointments)],
    );
    await client.query("commit");
    return id;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}
