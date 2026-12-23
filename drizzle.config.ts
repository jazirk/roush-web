import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";

// Read .env.local / .env the same way Next.js does, so `npm run db:migrate` uses the same settings as the app.
loadEnvConfig(process.cwd());

// Supabase: use the direct / session pooler connection (port 5432) for migrations.
const url = process.env.DATABASE_URL_DIRECT || process.env.DATABASE_URL || "";

// `db:generate` only writes SQL files and needs no database; `db:migrate` does.
if (!url && process.argv.some((a) => a === "migrate" || a === "push" || a === "studio")) {
  console.error(`
No database address found, so there is nothing to migrate.

• On your computer: you don't need this command. "npm run dev" uses the built-in
  demo database (.data/pglite) and applies new migrations to it automatically.
  Run "npm run db:reset-local" if you want to start the demo data from scratch.

• For Supabase: create .env.local in this folder (copy .env.example) and set
  DATABASE_URL_DIRECT to the Session pooler / direct connection string
  (Supabase → Project Settings → Database → Connection string), then run this again.
`);
  process.exit(1);
}

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url },
});
