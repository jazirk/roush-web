# Roush.ae — store and admin panel

The new roush.ae: a bilingual (English / Arabic) storefront with an admin panel for products, categories, brands, homepage banners, branches and staff.

**Built with:** Next.js 16 (App Router, Cache Components), Tailwind CSS 4, Drizzle ORM, Supabase (Postgres + image storage), hosted on Vercel.

## What's in this release (milestone 1)

**Store** (`/en/...` and `/ar/...`, right-to-left in Arabic)

- Homepage: hero slider, side offers, trust strip, shop by category, shop by brand, trending, services, branches, WhatsApp deals
- Category and brand pages with brand / category filters and sorting
- Product pages: colour and storage options, tabby / tamara instalment lines, live stock per branch, trade-in prompt, Google product data
- **Price on enquiry** products show a WhatsApp enquiry button instead of a price
- Search, cart with home delivery or click & collect, and a payment preference
- Orders are sent to the store WhatsApp (online payments come in milestone 2)
- EN / عربي button; visitors with an Arabic browser see a suggestion bar (never a forced redirect); the choice is remembered
- SEO: per-language URLs with hreflang, sitemap.xml, robots.txt, product and store structured data

**Admin** (`/admin`)

- Sign-in with roles: **Owner** (everything, incl. staff), **Manager** (catalogue, banners, branches), **Branch staff** (stock for their branch only)
- Products: add / edit with photos, price or price on enquiry, sale price, colours, storage, stock per branch, live tabby preview and Google preview; inline stock editing in the product list
- Categories & brands: add, rename, hide, reorder, icons, brand logo upload
- Homepage & banners: hero slides (desktop + phone images), side cards, announcement bar, on/off, scheduling (UAE time), ordering
- Branches: add / edit, opening hours, WhatsApp per branch, click & collect on/off
- Staff & account: add or remove staff, change your password

Every admin change updates the store immediately.

**Next (milestone 2):** online checkout (tabby, tamara, card), orders, WhatsApp orders with payment links, repairs & trade-ins board.

---

## Run it on your computer

Needs Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open <http://localhost:3000> for the store and <http://localhost:3000/admin> for the admin.

With no database settings, the app creates a local demo database in `.data/` with the starting catalogue. Sign in with:

- Email: `owner@roush.ae`
- Password: `roush-admin-2026` (or whatever you set as `ADMIN_PASSWORD` before the first run)

To start again from the demo data: `npm run db:reset-local`.

## Go live

### 1. Supabase (database and images)

1. Create a project at [supabase.com](https://supabase.com) (region: closest to the UAE, e.g. Mumbai or Frankfurt).
2. **Storage → New bucket** → name it `media` → make it **Public**.
3. Copy into `.env.local` (see `.env.example`):
   - Project Settings → Database → Connection string: the **Transaction pooler** URI as `DATABASE_URL`, and the **Session pooler** (or direct) URI as `DATABASE_URL_DIRECT`
   - Project Settings → API: the Project URL as `NEXT_PUBLIC_SUPABASE_URL` and the `service_role` key as `SUPABASE_SERVICE_ROLE_KEY`
   - A random `SESSION_PASSWORD` (32+ characters) and your own `ADMIN_EMAIL` / `ADMIN_PASSWORD`
4. Create the tables and the starting catalogue:

```bash
npm run db:migrate
npm run db:seed
```

### 2. GitHub

Create an empty **private** repository (no README), then:

```bash
git remote add origin https://github.com/<you>/roush-web.git
git push -u origin main
```

### 3. Vercel

1. **Add New → Project** → import the GitHub repository.
2. Add every variable from `.env.example` with your real values. Set `NEXT_PUBLIC_SITE_URL` to `https://roush.ae`.
3. Deploy. Every push to `main` deploys again.
4. **Settings → Domains** → add `roush.ae` and follow the DNS steps. Keep the old site running until you switch the domain.

### After launch

- Change the owner password in **Admin → Staff & account**, then add staff.
- Add branch opening hours, real product photos and official brand logos.
- Submit `https://roush.ae/sitemap.xml` in Google Search Console.

## Project layout

```
src/
  app/(store)/[lang]/   storefront pages (en / ar)
  app/(admin)/admin/    admin panel, actions.ts = all admin changes
  components/store/     store UI (header, cards, slider, cart)
  components/admin/     admin UI and forms
  db/                   schema, connection, starting data
  lib/                  catalogue queries, i18n, auth, storage, money
drizzle/                database migrations
```

After changing `src/db/schema.ts`, run `npm run db:generate` and commit the new migration.
