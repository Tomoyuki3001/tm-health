import type { ReactNode } from "react";
import { Shell } from "../../components/Shell.tsx";
import { requireRole } from "../../lib/session.ts";

const links = [
  { href: "/patient", label: "Find a doctor" },
  { href: "/patient/appointments", label: "My appointments" },
];

export default async function Layout({ children }: { children: ReactNode }) {
  await requireRole("patient");
  return <Shell who="Alex Kim, patient" links={links}>{children}</Shell>;
}
