import { Submit } from "../components/Submit.tsx";
import { TimeZone } from "../components/TimeZone.tsx";
import { start } from "./actions.ts";

const choices = [
  { role: "patient", title: "Try it as a patient", text: "Find a doctor and book a free time." },
  { role: "doctor", title: "Try it as a doctor", text: "See today’s appointments and answer requests." },
  { role: "admin", title: "Try it as an admin", text: "Approve new doctors." },
];

export default function Start() {
  return (
    <main className="mx-auto max-w-xl px-5 py-12 md:py-20">
      <p className="text-lg font-bold text-accent">TM Health</p>
      <h1 className="mt-3 text-4xl">Book a doctor without the phone call.</h1>
      <p className="mt-4 text-lg text-soft">
        This is a demo. Everyone in it is made up, and you get your own copy that nobody else sees. Please don’t enter
        real health information.
      </p>
      <form action={start} className="mt-8 border-t border-line">
        <TimeZone />
        {choices.map(({ role, title, text }) => (
          <Submit
            key={role}
            name="role"
            value={role}
            className="flex w-full cursor-pointer items-center justify-between gap-4 border-b border-line py-5 text-left hover:text-accent disabled:opacity-50"
          >
            <span>
              <b className="block text-lg">{title}</b>
              <span className="text-soft">{text}</span>
            </span>
            <span aria-hidden="true" className="text-2xl text-accent">›</span>
          </Submit>
        ))}
      </form>
    </main>
  );
}
