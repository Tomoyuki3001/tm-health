import type { ReactNode } from "react";
import { Shell } from "../../components/Shell.tsx";
import { requireRole } from "../../lib/session.ts";

const links = [
  { href: "/doctor", label: "Today" },
  { href: "/doctor/requests", label: "Requests" },
  { href: "/doctor/hours", label: "My hours" },
];

export default async function Layout({ children }: { children: ReactNode }) {
  await requireRole("doctor");
  return <Shell who="Dr. Maya Chen" links={links}>{children}</Shell>;
}
