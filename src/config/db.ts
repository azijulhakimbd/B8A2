
import net from "node:net";
import { Pool } from "pg";
import type {
  PoolClient,
  QueryResult,
  QueryResultRow,
} from "pg";

import { env } from "./env";

// Node 20+/22 autoSelectFamily defaults to a 250ms per-attempt timeout, which can
// fail high-latency IPv4 connections when IPv6 is unavailable.
if (typeof net.setDefaultAutoSelectFamilyAttemptTimeout === "function") {
  net.setDefaultAutoSelectFamilyAttemptTimeout(5000);
}

const isLocalDatabase =
  env.DATABASE_URL.includes("localhost") ||
  env.DATABASE_URL.includes("127.0.0.1");

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  ssl:
    env.NODE_ENV === "production" || !isLocalDatabase
      ? { rejectUnauthorized: false }
      : undefined,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 20000,
});

pool.on("error", (err) => {
  console.error("Unexpected PostgreSQL pool error:", err);
});

export const query = <
  T extends QueryResultRow = QueryResultRow,
>(
  text: string,
  params?: unknown[],
): Promise<QueryResult<T>> => {
  return pool.query<T>(text, params);
};

export const withTransaction = async <T>(
  callback: (client: PoolClient) => Promise<T>,
): Promise<T> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await callback(client);

    await client.query("COMMIT");

    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const connectDB = async (): Promise<void> => {
  const result = await query<{
    connected_at: Date;
    database_name: string;
  }>(
    `SELECT
      NOW() AS connected_at,
      current_database() AS database_name`,
  );

  console.log("✅ PostgreSQL connected successfully");
  console.log("Database:", result.rows[0].database_name);
  console.log("Connected at:", result.rows[0].connected_at);
};
