import type { ReactNode } from "react";
import { Shell } from "../../components/Shell.tsx";
import { requireRole } from "../../lib/session.ts";

export default async function Layout({ children }: { children: ReactNode }) {
  await requireRole("admin");
  return <Shell who="Admin" links={[{ href: "/admin", label: "Doctors" }]}>{children}</Shell>;
}
