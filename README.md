# ProfileEmail

A personal-profile + **curated daily-digest** email SaaS — a showcase of the latest 2026 stack:
**Next.js 16 · TypeScript · Supabase (Auth/Postgres/Storage/RLS) · Prisma 6 · Stripe · Resend + React Email**.

Users build a profile (topics, sources, timezone, send time), subscribe via Stripe, and receive one
personalized daily email aggregating fresh items from their chosen sources.

> **Status:** Planning. The full specification is in **[`PRD_ProfileEmail.md`](./PRD_ProfileEmail.md)**.
> Application code has not been scaffolded yet — development starts at Milestone 1 (see the PRD §17).

## Key design point — portable backend
Runs locally on **PostgreSQL** via the Supabase CLI local stack, and swaps to **hosted Supabase**
for production through **environment variables only** (no code changes). See PRD §8.

## Getting started (once development begins)
```bash
supabase start        # local Postgres + Auth + Storage + Studio
npm install
npx prisma migrate dev
npm run dev           # http://localhost:3000
```

## Source brief
Built from the Upwork brief at `../../job/upwork_project_description.txt`.
