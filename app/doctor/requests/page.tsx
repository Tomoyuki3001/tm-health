import { Requests } from "../../../components/Requests.tsx";
import { listRequests } from "../../../lib/clinic.ts";
import { requireRole } from "../../../lib/session.ts";

export default async function Page() {
  const { id, tz, today } = await requireRole("doctor");
  return (
    <div className="max-w-xl">
      <h1>Requests to answer</h1>
      <Requests requests={await listRequests(id)} tz={tz} today={today} />
    </div>
  );
}
