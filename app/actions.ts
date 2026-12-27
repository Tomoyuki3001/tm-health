"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as clinic from "../lib/clinic.ts";
import { createClinic } from "../lib/sample.ts";
import { getClinic, requireRole, type Role, roles, signIn } from "../lib/session.ts";

const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};

export async function start(form: FormData) {
  const role = roles.find((item) => item === text(form, "role"));
  if (!role) return;
  const id = (await getClinic())?.id ?? (await createClinic(text(form, "tz")));
  await signIn(id, role);
  redirect(`/${role satisfies Role}`);
}

export async function book(_: string, form: FormData): Promise<string> {
  const { id } = await requireRole("patient");
  const result = await clinic.book(id, text(form, "doctor"), text(form, "at"), text(form, "reason"));
  if (result === "booked") redirect("/patient/appointments?booked");
  revalidatePath("/patient", "layout");
  return {
    taken: "Someone just took that time. Please choose another one.",
    busy: "You already have an appointment at that time.",
    invalid: "That time can’t be booked. Please choose another one.",
  }[result];
}

export async function cancel(form: FormData) {
  const { id } = await requireRole("patient");
  await clinic.cancel(id, text(form, "id"));
  revalidatePath("/patient", "layout");
}

export async function answer(form: FormData) {
  const { id } = await requireRole("doctor");
  await clinic.answer(id, text(form, "id"), text(form, "answer") === "approved" ? "approved" : "declined");
  revalidatePath("/doctor", "layout");
}

export async function setHours(_: string, form: FormData): Promise<string> {
  const { id } = await requireRole("doctor");
  const days = form.getAll("days").map(Number);
  const saved = await clinic.setHours(id, text(form, "opens"), text(form, "closes"), days);
  revalidatePath("/doctor", "layout");
  return saved ? "Saved." : "The closing time must be later than the opening time.";
}

export async function setDoctorStatus(form: FormData) {
  const { id } = await requireRole("admin");
  await clinic.setDoctorStatus(id, text(form, "id"), text(form, "status") === "approved" ? "approved" : "blocked");
  revalidatePath("/admin");
}
