/**
 * Seeds a fresh Supabase database with the starting catalogue and owner login.
 * Usage: set DATABASE_URL_DIRECT, ADMIN_EMAIL and ADMIN_PASSWORD in .env.local, then `npm run db:seed`.
 * Does nothing if the database already has staff accounts.
 */
import { loadEnvConfig } from "@next/env";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "../src/db/schema";
import { seedDatabase } from "../src/db/seed";

// Read .env.local / .env the same way Next.js does.
loadEnvConfig(process.cwd());

const DEMO_PASSWORD = "roush-admin-2026";

async function main() {
  const url = process.env.DATABASE_URL_DIRECT || process.env.DATABASE_URL;
  if (!url) throw new Error("Set DATABASE_URL_DIRECT in .env.local first (Supabase → Connect → Session pooler).");

  // The owner account created here is the real admin login, so never fall back to the demo password from the README.
  const pass = process.env.ADMIN_PASSWORD ?? "";
  if (pass.length < 12 || pass === DEMO_PASSWORD || pass === "change-this-to-a-strong-password") {
    throw new Error("Set ADMIN_PASSWORD in .env.local to a strong password (12+ characters, not the demo one) before seeding a real database.");
  }

  const client = postgres(url, { prepare: false, max: 1 });
  const db = drizzle(client, { schema });
  const seeded = await seedDatabase(db, { onlyIfEmpty: true });
  console.log(seeded ? "Seeded starting catalogue and owner account." : "Database already has staff accounts — nothing seeded.");
  await client.end();
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
