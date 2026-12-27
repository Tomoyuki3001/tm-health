import { neonConfig, Pool } from "@neondatabase/serverless";

const LOCAL = "postgres://postgres:local@127.0.0.1:5455/tm_health";

const url = process.env.DATABASE_URL ?? (process.env.NODE_ENV === "production" ? undefined : LOCAL);
if (!url) throw new Error("DATABASE_URL is not set");

if (new URL(url).hostname === "127.0.0.1") {
  // The database from compose.yaml, reached through its proxy.
  neonConfig.wsProxy = () => "127.0.0.1:5456/v1";
  neonConfig.useSecureWebSocket = false;
  neonConfig.pipelineConnect = false;
}

export const db = new Pool({ connectionString: url, max: 5, idleTimeoutMillis: 10_000 });
// Neon closes idle connections when it goes to sleep. The next query opens a new one.
db.on("error", (error: Error) => console.error("Idle database connection closed:", error.message));
