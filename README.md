# TM Health

A demo of booking a doctor's appointment. Patients pick a free time, doctors answer requests and see their day, and an admin approves new doctors.

**[Try the demo](https://tm-health-eosin.vercel.app/)**

There is no sign-up. You choose a role and get your own copy of a clinic, filled with made-up people. It is not a real service, so please don't enter real health information.

It is a new take on a project I built in early 2024 by following a YouTube tutorial, to learn how a full app and its database fit together. This time I worked with Claude.

## How it works

- **Two people can't get the same time.** The database has a unique index on the doctor and the time, so it refuses the second booking even when both arrive at once.
- **Only real free times can be booked.** One SQL function decides which times a doctor offers, and both the page and the booking use it.
- **Every page and action checks the role on the server.** Each query is also limited to the visitor's own clinic.
- **Clinics are temporary.** Those older than 7 days are deleted when someone starts a new one.

Built with Next.js, React, TypeScript, Tailwind CSS and Neon (Postgres).

## Development

You need Node.js 22.18 or later and Docker.

```sh
npm install
npm run db      # start a local database and create its tables
npm run dev     # start the app
npm test        # run the tests against the local database
npm run check   # check the types
```

To deploy, run `schema.sql` in the Neon SQL editor and set `DATABASE_URL`.
