import { readFileSync } from "node:fs";
import { db } from "../lib/db.ts";

await db.query(readFileSync(new URL("../schema.sql", import.meta.url), "utf8"));
await db.end();
console.log("The database is ready.");
