# Don Owens Fitness — Full-Stack Next.js Platform

Complete full-stack website, REST API backend, Prisma database, and protected Admin Portal built with **Next.js 15 (App Router)**, **React 19**, **TypeScript**, **Prisma**, **Zod**, **bcryptjs**, and **jose** JWT sessions.

## Project Structure

```text
DonOwens/
├── public/images/            # Public brand assets & portraits
├── prisma/
│   ├── schema.prisma         # Relational database schema (SQLite dev / Postgres prod)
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

## Production Database Note

SQLite is configured for instant zero-setup local development. For production deployment (Vercel, Railway, Render, etc.):
1. Change `provider = "sqlite"` to `provider = "postgresql"` in `prisma/schema.prisma`.
2. Set `DATABASE_URL` to your PostgreSQL connection string.
3. Set a strong random `SESSION_SECRET` and update `NEXT_PUBLIC_SITE_URL` and `ADMIN_SEED_PASSWORD`.
4. Run `npx prisma db push && npm run db:seed`.
