import { Pool } from "pg";
import { attachDatabasePool } from "@vercel/functions";

let pool: Pool | null = null;
let schemaReady: Promise<void> | null = null;

export function getDatabaseUrl(): string | undefined {
  return process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
}

export function getPool(): Pool {
  if (!pool) {
    const connectionString = getDatabaseUrl();
    if (!connectionString) {
      throw new Error("DATABASE_URL is not configured");
    }
    pool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 20_000,
      connectionTimeoutMillis: 10_000,
    });
    try {
      attachDatabasePool(pool);
    } catch {
      /* safe outside Fluid Compute */
    }
  }
  return pool;
}

/**
 * Ensures Obioma's domain tables exist in Postgres.
 * Better Auth tables ("user", "session", "account", "verification") are created
 * by `npx auth@latest migrate`.
 */
export function ensureAppSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      const p = getPool();
      await p.query(`
        CREATE TABLE IF NOT EXISTS obioma_workshops (
          user_id TEXT PRIMARY KEY,
          workshop_name TEXT NOT NULL DEFAULT '',
          city TEXT NOT NULL DEFAULT '',
          phone TEXT NOT NULL DEFAULT '',
          unit TEXT NOT NULL DEFAULT 'in',
          seam DOUBLE PRECISION NOT NULL DEFAULT 0.5,
          fabric_width INTEGER NOT NULL DEFAULT 45,
          credits INTEGER NOT NULL DEFAULT 5,
          credits_month TEXT NOT NULL DEFAULT '',
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS obioma_clients (
          user_id TEXT NOT NULL,
          client_id TEXT NOT NULL,
          full_name TEXT NOT NULL,
          phone_number TEXT NOT NULL DEFAULT '',
          profile_type TEXT NOT NULL DEFAULT 'female',
          notes TEXT NOT NULL DEFAULT '',
          measurements JSONB NOT NULL,
          last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          PRIMARY KEY (user_id, client_id)
        );
        CREATE INDEX IF NOT EXISTS idx_obioma_clients_user ON obioma_clients (user_id, last_updated DESC);

        CREATE TABLE IF NOT EXISTS obioma_orders (
          user_id TEXT NOT NULL,
          order_id TEXT NOT NULL,
          client_id TEXT NOT NULL DEFAULT '',
          client_name TEXT NOT NULL,
          client_phone TEXT NOT NULL DEFAULT '',
          title TEXT NOT NULL,
          garment_type TEXT NOT NULL DEFAULT 'gown',
          status TEXT NOT NULL DEFAULT 'measured',
          fabric_note TEXT NOT NULL DEFAULT '',
          fabric_yards DOUBLE PRECISION NOT NULL DEFAULT 0,
          total_ngn INTEGER NOT NULL DEFAULT 0,
          deposit_ngn INTEGER NOT NULL DEFAULT 0,
          material_cost_ngn INTEGER NOT NULL DEFAULT 0,
          fitting_date TEXT NOT NULL DEFAULT '',
          due_date TEXT NOT NULL DEFAULT '',
          notes TEXT NOT NULL DEFAULT '',
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          PRIMARY KEY (user_id, order_id)
        );
        CREATE INDEX IF NOT EXISTS idx_obioma_orders_user ON obioma_orders (user_id, updated_at DESC);

        CREATE TABLE IF NOT EXISTS obioma_ai_messages (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          role TEXT NOT NULL,
          content TEXT NOT NULL,
          action JSONB,
          context_page TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_obioma_ai_user ON obioma_ai_messages (user_id, created_at DESC);
      `);
    })().catch((err) => {
      schemaReady = null;
      throw err;
    });
  }
  return schemaReady;
}
