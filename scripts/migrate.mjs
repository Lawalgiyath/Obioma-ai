import fs from "node:fs";
import path from "node:path";
import pg from "pg";
import { betterAuth } from "better-auth";
import { getMigrations } from "better-auth/db/migration";

const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"]*)"?\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

const connectionString = process.env.DATABASE_URL ?? process.env.DATABASE_URL_POOLED ?? process.env.POSTGRES_URL;
if (!connectionString) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}

const pool = new pg.Pool({ connectionString });

const auth = betterAuth({
  database: pool,
  secret: process.env.BETTER_AUTH_SECRET || "migration-placeholder-secret-32-chars",
  emailAndPassword: { enabled: true },
  user: {
    additionalFields: {
      workshopName: { type: "string", required: false, defaultValue: "", input: true },
      city: { type: "string", required: false, defaultValue: "", input: true },
      phone: { type: "string", required: false, defaultValue: "", input: true },
    },
  },
});

const { toBeCreated, toBeAdded, runMigrations } = await getMigrations(auth.options);
console.log(
  "Better Auth migrations — create:",
  toBeCreated.map((t) => t.table),
  "alter:",
  toBeAdded.map((t) => t.table),
);
await runMigrations();

await pool.query(`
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

const res = await pool.query(
  "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name",
);
console.log("Postgres tables ready:", res.rows.map((r) => r.table_name));
await pool.end();
