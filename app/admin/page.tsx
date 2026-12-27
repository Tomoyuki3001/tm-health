import { Submit } from "../../components/Submit.tsx";
import { listAllDoctors } from "../../lib/clinic.ts";
import { requireRole } from "../../lib/session.ts";
import { setDoctorStatus } from "../actions.ts";

const words = { pending: "Waiting for approval", approved: "Approved", blocked: "Blocked" };

export default async function Admin() {
  const { id } = await requireRole("admin");
  const doctors = await listAllDoctors(id);
  return (
    <div className="max-w-2xl">
      <h1>Doctors</h1>
      <p className="mt-1 text-soft">Patients can only book approved doctors. Blocking a doctor cancels their upcoming appointments.</p>
      <ul className="mt-3">
        {doctors.map((doctor) => (
          <li key={doctor.id} className="flex items-center justify-between gap-4 border-b border-line py-4">
            <div>
              <h2>Dr. {doctor.name}</h2>
              <p className="text-soft">{doctor.specialty}, {doctor.years} years</p>
              <p className={doctor.status === "pending" ? "font-semibold text-accent" : "text-soft"}>
                {words[doctor.status]}{doctor.upcoming > 0 && `, ${doctor.upcoming} upcoming`}
              </p>
            </div>
            <form action={setDoctorStatus}>
              <input type="hidden" name="id" value={doctor.id} />
              {doctor.status === "approved" ? (
                <Submit name="status" value="blocked" className="btn btn-light" aria-label={`Block Dr. ${doctor.name}`}>Block</Submit>
              ) : (
                <Submit name="status" value="approved" className="btn" aria-label={`Approve Dr. ${doctor.name}`}>Approve</Submit>
              )}
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
