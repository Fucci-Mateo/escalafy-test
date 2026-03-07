import { Pool } from "pg";

// Armamos el pool una sola vez; en serverless se reutiliza entre invocaciones.
const globalForDb = globalThis as unknown as { pool: Pool | undefined };

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString || typeof connectionString !== "string") {
    throw new Error("DATABASE_URL tiene que estar definida y ser un string.");
  }
  const parsed = new URL(connectionString);
  // SCRAM exige que la contraseña sea string; si no viene en la URL o el env viene raro, mandamos ''.
  const password =
    parsed.password !== undefined && parsed.password !== null
      ? decodeURIComponent(parsed.password)
      : "";
  return new Pool({
    host: parsed.hostname,
    port: parsed.port ? parseInt(parsed.port, 10) : 5432,
    user: parsed.username ? decodeURIComponent(parsed.username) : undefined,
    password,
    database: parsed.pathname?.slice(1) ? decodeURIComponent(parsed.pathname.slice(1)) : undefined,
    ssl: parsed.searchParams.get("sslmode") === "require" ? { rejectUnauthorized: false } : undefined,
  });
}

export const pool = globalForDb.pool ?? createPool();

if (process.env.NODE_ENV !== "production") globalForDb.pool = pool;
