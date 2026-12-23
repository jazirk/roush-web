/**
 * Database connection.
 *
 * - Production / Supabase: set DATABASE_URL to the Supabase Postgres connection
 *   string (use the "Transaction pooler" URL on Vercel). Run `npm run db:migrate`
 *   and `npm run db:seed` once against it.
 * - Local development: leave DATABASE_URL empty. An embedded Postgres (PGlite)
 *   is created in ./.data/pglite, migrated and filled with demo data automatically.
 */
import path from "node:path";
import { drizzle as drizzlePg, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { seedDatabase } from "./seed";

export type DB = PostgresJsDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { __roushDb?: Promise<DB> };

async function createLocalDb(): Promise<DB> {
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");

  // During `next build` several workers prerender in parallel, so each gets
  // its own in-memory copy of the demo data instead of sharing one folder.
  const isBuild = process.env.NEXT_PHASE === "phase-production-build";
  const dataDir = isBuild ? undefined : path.join(process.cwd(), ".data", "pglite");
  if (dataDir) (await import("node:fs")).mkdirSync(dataDir, { recursive: true });
  const client = dataDir ? new PGlite(dataDir) : new PGlite();
  const db = drizzle(client, { schema }) as unknown as DB;

  await migrate(db as never, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  await seedDatabase(db, { onlyIfEmpty: true });
  return db;
}

async function createDb(): Promise<DB> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const client = postgres(url, {
      // Required for Supabase's transaction pooler.
      prepare: false,
      max: 5,
      // Serverless instances are paused between requests and idle sockets can die while paused.
      // Close idle connections quickly, recycle old ones, and fail fast instead of hanging
      // (a hung query made cached store pages time out on Vercel after ~50 s).
      idle_timeout: 20,
      max_lifetime: 60 * 5,
      connect_timeout: 10,
    });
    return drizzlePg(client, { schema });
  }
  if (process.env.VERCEL) {
    throw new Error("DATABASE_URL is not set. Add your Supabase connection string in Vercel → Settings → Environment Variables.");
  }
  return createLocalDb();
}

export function getDb(): Promise<DB> {
  if (!globalForDb.__roushDb) {
    globalForDb.__roushDb = createDb().catch((err) => {
      globalForDb.__roushDb = undefined;
      throw err;
    });
  }
  return globalForDb.__roushDb;
}

export { schema };
