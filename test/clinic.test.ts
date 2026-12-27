import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import * as clinic from "../lib/clinic.ts";
import { db } from "../lib/db.ts";
import { createClinic } from "../lib/sample.ts";

let id: string;
let chen: string;
const made: string[] = [];

beforeEach(async () => {
  id = await createClinic("America/Vancouver");
  made.push(id);
  chen = (await clinic.getMyself(id)).id;
});
after(async () => {
  await db.query("delete from clinics where id = any($1)", [made]);
  await db.end();
});

/** A free time a few days ahead, so that the tests do not depend on the hour. */
async function freeTime(doctor = chen, skip = 0) {
  const days = await clinic.listFreeTimes(id, doctor);
  return days.slice(3).flatMap(({ times }) => times)[skip]!;
}
const local = async (days: number, time: string) =>
  (await db.query("select (((now() at time zone tz)::date + $2::int + $3::time) at time zone tz) at from clinics where id = $1", [id, days, time])).rows[0].at.toISOString();

test("only one of many bookings at the same moment gets the time", async () => {
  const at = (await freeTime()).toISOString();
  const others = ["Priya Shah", "Sam Rivera", "Jordan Lee", "Emma Novak", "Tomas Silva", "Grace Park"];
  const results = await Promise.allSettled([
    ...Array.from({ length: 10 }, () => clinic.book(id, chen, at, "Checkup")),
    ...others.map((name) =>
      db.query("insert into appointments (clinic_id, doctor_id, patient_id, starts_at, reason) select $1, $2, id, $3, 'x' from patients where clinic_id = $1 and name = $4", [id, chen, at, name])),
  ]);
  const won = results.filter((r) => r.status === "fulfilled" && (typeof r.value !== "string" || r.value === "booked"));
  assert.equal(won.length, 1);
  const { rows } = await db.query("select count(*)::int n from appointments where doctor_id = $1 and starts_at = $2", [chen, at]);
  assert.equal(rows[0].n, 1);
});

test("a taken time is no longer offered, and comes back after a cancel", async () => {
  const at = await freeTime();
  const offered = async () => (await clinic.listFreeTimes(id, chen)).some((d) => d.times.some((t) => +t === +at));
  assert.ok(await offered());
  assert.equal(await clinic.book(id, chen, at.toISOString(), "Checkup"), "booked");
  assert.ok(!(await offered()));
  const mine = (await clinic.listMine(id)).find((a) => +a.starts_at === +at)!;
  assert.ok(await clinic.cancel(id, mine.id));
  assert.ok(!(await clinic.cancel(id, mine.id)));
  assert.ok(await offered());
});

test("times outside the hours, at lunch, in the past or too far ahead are refused", async () => {
  for (const [days, time] of [[3, "08:30"], [3, "17:00"], [3, "12:00"], [3, "09:10"], [-1, "10:00"], [7, "10:00"]] as const)
    assert.equal(await clinic.book(id, chen, await local(days, time), "Checkup"), "invalid", `${days} ${time}`);
  for (const at of ["", "tomorrow"]) assert.equal(await clinic.book(id, chen, at, "Checkup"), "invalid");
  const at = (await freeTime()).toISOString();
  for (const reason of ["", "  ", "x".repeat(201)]) assert.equal(await clinic.book(id, chen, at, reason), "invalid");
});

test("a patient cannot see two doctors at the same time", async () => {
  await clinic.setHours(id, "09:00", "17:00", [1, 2, 3, 4, 5, 6, 7]);
  const other = (await clinic.listDoctors(id)).find((d) => d.name === "Omar Haddad")!;
  const at = (await freeTime(other.id)).toISOString();
  assert.equal(await clinic.book(id, other.id, at, "Checkup"), "booked");
  assert.equal(await clinic.book(id, chen, at, "Checkup"), "busy");
});

test("one clinic cannot touch another", async () => {
  const other = await createClinic("Asia/Tokyo");
  made.push(other);
  const request = (await clinic.listRequests(id))[0]!;
  const mine = (await clinic.listMine(id))[0]!;
  assert.ok(!(await clinic.answer(other, request.id, "approved")));
  assert.ok(!(await clinic.cancel(other, mine.id)));
  assert.ok(!(await clinic.setDoctorStatus(other, chen, "blocked")));
  assert.equal(await clinic.getDoctor(other, chen), undefined);
  assert.equal(await clinic.book(other, chen, (await freeTime()).toISOString(), "Checkup"), "invalid");
});

test("a doctor answers a request once, and only their own", async () => {
  const request = (await clinic.listRequests(id))[0]!;
  assert.ok(await clinic.answer(id, request.id, "approved"));
  assert.ok(!(await clinic.answer(id, request.id, "declined")));
  const omar = (await clinic.listDoctors(id)).find((d) => d.name === "Omar Haddad")!;
  const at = await freeTime(omar.id);
  assert.equal(await clinic.book(id, omar.id, at.toISOString(), "Checkup"), "booked");
  const his = (await clinic.listMine(id)).find((a) => +a.starts_at === +at)!;
  assert.ok(!(await clinic.answer(id, his.id, "approved")));
});

test("a patient cannot cancel someone else's appointment", async () => {
  const request = (await clinic.listRequests(id)).find((a) => a.patient !== "Alex Kim")!;
  assert.ok(!(await clinic.cancel(id, request.id)));
});

test("only approved doctors can be booked, and blocking cancels what is to come", async () => {
  const all = await clinic.listAllDoctors(id);
  const nina = all.find((d) => d.status === "pending")!;
  assert.ok(!(await clinic.listDoctors(id)).some((d) => d.id === nina.id));
  assert.ok(await clinic.setDoctorStatus(id, nina.id, "approved"));
  assert.ok((await clinic.listDoctors(id)).some((d) => d.id === nina.id));
  const at = (await freeTime()).toISOString();
  assert.ok(await clinic.setDoctorStatus(id, chen, "blocked"));
  assert.equal(await clinic.book(id, chen, at, "Checkup"), "invalid");
  assert.ok((await clinic.listMine(id)).filter((a) => a.starts_at > new Date()).every((a) => a.status === "canceled"));
});

test("new hours change what is offered", async () => {
  assert.ok(await clinic.setHours(id, "13:00", "14:00", [1, 2, 3, 4, 5, 6, 7]));
  assert.equal((await clinic.listFreeTimes(id, chen))[3]!.times.length, 2);
  for (const [opens, closes, days] of [["14:00", "13:00", [1]], ["9:00", "10:00", [1]], ["09:00", "10:00", [8]]] as const)
    assert.ok(!(await clinic.setHours(id, opens, closes, [...days])));
});

test("a clinic follows the visitor's own time zone, and an unknown one is replaced", async () => {
  const tokyo = await createClinic("Asia/Tokyo");
  const odd = await createClinic("Nowhere/Land");
  made.push(tokyo, odd);
  const today = await clinic.listToday(tokyo);
  assert.equal(today[0]!.at.toLocaleTimeString("en-GB", { timeZone: "Asia/Tokyo" }), "09:00:00");
  assert.equal((await clinic.findClinic(odd))!.tz, "America/Vancouver");
  assert.equal(await clinic.findClinic("' or 1=1"), undefined);
});
