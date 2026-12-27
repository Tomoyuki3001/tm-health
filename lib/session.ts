import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { findClinic } from "./clinic.ts";

export const roles = ["patient", "doctor", "admin"] as const;
export type Role = (typeof roles)[number];

const options = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  maxAge: 60 * 60 * 24 * 7,
} as const;

/** The visitor's clinic, if it still exists. Its id is random, so it cannot be guessed. */
export const getClinic = cache(async () => findClinic((await cookies()).get("clinic")?.value ?? ""));

export async function signIn(clinic: string, role: Role) {
  const jar = await cookies();
  jar.set("clinic", clinic, options);
  jar.set("role", role, options);
}

/** Every page and every action starts here, so nobody acts in a role they are not in. */
export async function requireRole(role: Role) {
  const clinic = await getClinic();
  if (!clinic || (await cookies()).get("role")?.value !== role) redirect("/");
  return clinic;
}
