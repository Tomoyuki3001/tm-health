import { getMyself } from "../../../lib/clinic.ts";
import { requireRole } from "../../../lib/session.ts";
import { HoursForm } from "./HoursForm.tsx";

export default async function Page() {
  const { id } = await requireRole("doctor");
  const { opens, closes, days } = await getMyself(id);
  return (
    <div className="max-w-xl">
      <h1>My hours</h1>
      <p className="mt-1 text-soft">Patients can book these times. Appointments you already have won’t change.</p>
      <HoursForm opens={opens} closes={closes} days={days} />
    </div>
  );
}
