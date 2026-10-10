/**
 * Seeds a fresh Supabase database with the starting catalogue and owner login.
 * Usage: DATABASE_URL=... ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run db:seed
 */
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "../src/db/schema";
import { seedDatabase } from "../src/db/seed";

async function main() {
  const url = process.env.DATABASE_URL_DIRECT || process.env.DATABASE_URL;
  if (!url) throw new Error("Set DATABASE_URL (or DATABASE_URL_DIRECT) first.");
  const client = postgres(url, { prepare: false, max: 1 });
  const db = drizzle(client, { schema });
  const seeded = await seedDatabase(db, { onlyIfEmpty: true });
  console.log(seeded ? "Seeded starting catalogue and owner account." : "Database already has staff accounts — nothing seeded.");
  await client.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
