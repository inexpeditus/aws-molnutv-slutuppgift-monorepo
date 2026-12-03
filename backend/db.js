import pg from "pg";
import { readFileSync } from "node:fs";

// Reads PGHOST, PGUSER, PGPASSWORD etc. from the environment
export const pool = new pg.Pool();

pool.on("error", (err) => {
  console.error("Database pool error:", err.message);
});

export async function initDb() {
  const file = new URL("./schema.sql", import.meta.url);
  await pool.query(readFileSync(file, "utf8"));
}

export async function transaction(work) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
