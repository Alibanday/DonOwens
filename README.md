# Don Owens Fitness — Full-Stack Next.js Platform

Complete full-stack website, REST API backend, Prisma database, and protected Admin Portal built with **Next.js 15 (App Router)**, **React 19**, **TypeScript**, **Prisma**, **Zod**, **bcryptjs**, and **jose** JWT sessions.

## Project Structure

```text
DonOwens/
├── public/images/            # Public brand assets & portraits
├── prisma/
│   ├── schema.prisma         # Database schema (Supabase Postgres)
│   └── seed.ts               # Idempotent seed script (admin, settings, blog, FAQ, product)
├── src/
│   ├── app/
│   │   ├── route.ts          # Home page (serves src/html/index.html)
│   │   ├── (site)/           # Public page routes (About, Coaching, Schedule, Blog, Shop, Contact), each serving its src/html design
│   │   ├── admin/
│   │   │   ├── login/        # Branded Admin Login page
│   │   │   └── (dashboard)/  # Protected Admin Console (Dashboard, Inquiries, Appointments, Quotes, Blog, Comments, Products, Testimonials, FAQs, Settings)
│   │   └── api/
│   │       ├── auth/         # login, logout, me, password change
│   │       ├── contact/      # Public inquiry submission
│   │       ├── appointments/ # Public consultation requests
│   │       ├── quotes/       # Public equipment quote requests
│   │       ├── comments/     # Public blog comment submission (moderated)
│   │       ├── blog/         # Public blog search API
│   │       ├── settings/     # Public business settings API
│   │       └── admin/        # Protected CRUD APIs for every resource
│   ├── html/                 # The public page designs (edit these to change how the site looks)
│   ├── components/
│   │   └── admin/            # AdminSidebar, BlogEditorForm
│   ├── lib/
│   │   ├── html-pages.ts     # Serves src/html pages with admin settings, blog posts and FAQs filled in
│   │   ├── auth.ts           # JWT signing/verification + requireAdmin() DB check
│   │   ├── db.ts             # Prisma client singleton
│   │   ├── api.ts            # Unified JSON response & error handling
│   │   ├── rate-limit.ts     # API rate limiting
│   │   ├── site-data.ts      # Server-side public data loaders
│   │   ├── slug.ts           # Slug, currency & date formatting utilities
│   │   └── validations/      # Zod validation schemas
│   ├── types/                # Shared TypeScript types
│   └── middleware.ts         # Edge auth guard for /admin/* and /api/admin/*
├── .env.example              # Environment variable template
├── next.config.ts
└── tsconfig.json
```

## Quick Start

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment**
   Copy `.env.example` to `.env` (already generated locally with a secure random `SESSION_SECRET`).

3. **Initialize & seed the database**
   ```bash
   npm run db:generate
   npm run db:push
   npm run db:seed
   ```

4. **Start development server**
   ```bash
   npm run dev
   ```

5. **Open the app**
   - Public site: `http://localhost:3000`
   - Admin login: `http://localhost:3000/admin/login`
   - Default seed credentials (from `.env`): `admin@donowensfitness.com` / `ChangeMeNow!2026` (**change immediately via Admin → Settings & Security**)

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js dev server |
| `npm run build` | Generate Prisma client and build production app |
| `npm run start` | Start production server |
| `npm run typecheck` | Run strict TypeScript check |
| `npm run db:push` | Push Prisma schema to database |
| `npm run db:seed` | Seed initial admin, settings, products, blog post, FAQs |
| `npm run db:studio` | Open Prisma Studio database viewer |

## Hosting: Vercel + Supabase + Cloudinary

The site runs on **Vercel**, the database is **Supabase Postgres**, and images uploaded from the dashboard go to **Cloudinary**.

### 1. Supabase (database)
1. Create a project (region: East US, next to Vercel's default region).
2. **Connect** → copy the **Transaction pooler** string (port 6543) for `DATABASE_URL`, adding `?pgbouncer=true&connection_limit=5&pool_timeout=30` to the end, and the **Session pooler** string (port 5432) for `DIRECT_URL`. Put your database password in place of `[YOUR-PASSWORD]`; if it has symbols such as `@ # / ? %`, percent-encode them.

### 2. Cloudinary (images)
Dashboard → **API Keys** → copy the **API environment variable** (`cloudinary://…`) into `CLOUDINARY_URL`. Uploads go to the `don-owens/products` and `don-owens/blog` folders.

### 3. Create the tables and copy the data
Put `DATABASE_URL`, `DIRECT_URL` and `CLOUDINARY_URL` in your local `.env`, then:
```bash
npm run db:generate
npm run db:push                       # creates the tables in Supabase
node scripts/db-transfer.mjs import   # copies prisma/data-export.json in
```
`prisma/data-export.json` was exported from the old SQLite database with `node scripts/db-transfer.mjs export`. It holds password hashes and customer details: it stays out of git, so delete it once the import is done. For a fresh, empty database use `npm run db:seed` instead.

### 4. Vercel
Project → **Settings → Environment Variables**, for Production (and Preview if you use it):

| Name | Value |
| --- | --- |
| `DATABASE_URL` | Supabase transaction pooler string (port 6543) |
| `DIRECT_URL` | Supabase session pooler string (port 5432) |
| `CLOUDINARY_URL` | `cloudinary://API_KEY:API_SECRET@CLOUD_NAME` |
| `SESSION_SECRET` | a new long random string (`openssl rand -base64 32`) |
| `NEXT_PUBLIC_SITE_URL` | the site's address, e.g. `https://your-project.vercel.app` |

Then redeploy. Every push to `main` deploys again.

Local development uses the same `.env` settings. Without `CLOUDINARY_URL`, local uploads are saved to the `uploads/` folder instead; on Vercel the dashboard refuses uploads until Cloudinary is set, since Vercel keeps no files.
