# ProfileEmail — Product Requirements Document (PRD)

**Project:** ProfileEmail — a personal-profile + curated daily-digest email SaaS
**Stack:** Next.js 16 · TypeScript · Supabase (Auth/Postgres/Storage/RLS) · Prisma 6 · Stripe · Resend + React Email
**Author:** Zaldy Jabiñar · **Status:** Draft for build · **Timeframe:** 6 weeks
**Source brief:** `SPA_Version/job/upwork_project_description.txt` (Upwork: "personal profile and daily email app — Next.js, Supabase, Stripe, 6 weeks")

---

## 1. Overview & Purpose
ProfileEmail lets a user create an account and a **personal profile** describing what they care about (topics, content sources, timezone, preferred delivery time), subscribe to a paid plan, and receive a **personalized daily digest email** that aggregates the latest items from their chosen topics/sources.

It demonstrates a complete, production-grade implementation of the canonical 2026 SaaS stack (Next.js + Supabase + Stripe) plus transactional email and scheduled jobs, with a deliberately **portable data/backend layer**: it runs locally on PostgreSQL (via the Supabase CLI's local stack) and swaps to hosted Supabase for production through **configuration only** — no code changes.

## 2. Goals / Non-Goals
**Goals**
- Full auth + profile system, subscription billing, content aggregation, and reliable daily delivery — end to end.
- Showcase the **latest** stable stack and best practices (Server Components/Actions, RLS, webhooks, idempotent jobs).
- **Local-first dev:** clone → `supabase start` → `npm run dev` works with zero cloud accounts; **prod = env swap only.**
- Clean architecture: small, single-purpose modules behind well-defined interfaces; typed end to end.

**Non-Goals (YAGNI for MVP)**
- AI-generated/summarized content (future), native mobile app, team/org accounts, multi-language, in-app realtime feed, advanced analytics, social sharing. See §20.

## 3. Target Users / Personas
- **The Subscriber** — wants a single, curated daily email instead of doomscrolling many sites; configures topics/sources and a send time.
- **The Admin/Owner (you)** — curates the topic/source catalog, monitors delivery health and billing.

## 4. Product Scope — MVP Features & User Stories
1. **Auth** — sign up / sign in (email+password and magic link via Supabase Auth; Google OAuth optional), sign out, password reset, protected dashboard, session via `@supabase/ssr`.
2. **Profile** — display name, avatar (Supabase Storage), timezone, preferred send hour, digest status (active/paused). *"As a user I can set when and whether I receive my digest."*
3. **Interests** — pick from a **topic catalog** and curated **sources (RSS/Atom feeds)** per topic; Pro users can add **custom feed URLs**. *"As a user I choose what my digest covers."*
4. **Billing** — Free vs Pro plans; Stripe Checkout to subscribe; Customer Portal to manage/cancel; features gated by entitlement. *"As a user I can upgrade and manage my subscription."*
5. **Daily digest** — at the user's local send time, aggregate recent items from selected sources, render a branded HTML email, and send via Resend. *"As a user I get one relevant email per day."*
6. **History & preview** — dashboard shows past digests and a **"preview/send test"** of today's digest on demand.
7. **Unsubscribe / pause** — one-click pause + email footer unsubscribe link (compliance).

## 5. Tech Stack (latest stable — mid-2026) & Rationale
| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js 16** (App Router, React 19.2, **React Compiler 1.0**, Server Components/Actions) | Canonical full-stack React; route handlers for webhooks/cron; SSR auth |
| Language | **TypeScript** (strict) | End-to-end type safety |
| UI | **Tailwind CSS v4** + **shadcn/ui** (Radix) + lucide-react | Fast, accessible, modern design system |
| Auth & Platform | **Supabase** (Auth/GoTrue, Postgres, Storage, RLS) | Job requirement; managed auth + storage + row security |
| ORM | **Prisma 6** (`@prisma/client`, `@prisma/adapter-pg`, `pg`) | Type-safe schema/migrations over Supabase Postgres |
| Validation | **Zod** + **react-hook-form** | Schema validation for Server Actions, forms, env |
| Payments | **Stripe** (Checkout, Customer Portal, Webhooks; Node SDK) | Subscriptions, PCI-handled hosted checkout |
| Email | **Resend** + **React Email** | React-authored transactional + digest templates |
| Scheduling | **Supabase Cron (pg_cron)** → secured endpoint/Edge Function | Native to Supabase; per-timezone hourly dispatch |
| Feeds | **rss-parser** (or `feed`/`fast-xml-parser`) | Parse RSS/Atom sources |
| Data fetching | React Server Components + Server Actions (TanStack Query only if needed client-side) | Minimize client JS |
| Testing | **Vitest** (unit) + **Playwright** (e2e) | Logic + critical-path coverage |
| Tooling | ESLint + Prettier + TypeScript + Husky (optional) | Consistency |
| CI/CD | **GitHub Actions** → **Vercel** (app) + **Supabase** (backend) | Standard 2026 deploy |

## 6. Architecture (high level)
- **Next.js App Router** serves the marketing/landing pages, auth pages, the authenticated dashboard, and **route handlers** under `app/api/*` (Stripe webhook, cron dispatch, checkout/portal session creation).
- **Supabase** provides identity (Auth), the Postgres database (accessed by Prisma for app data, and by the Supabase client where RLS-scoped reads are convenient), Storage (avatars), and **pg_cron** for scheduling.
- **Prisma** owns the `public` schema (migrations, types, server-side data access via the service layer). Supabase owns the `auth` schema.
- **Scheduled pipeline:** pg_cron (hourly) → calls `POST /api/cron/dispatch` (with `CRON_SECRET`) → selects due users → refreshes feeds → builds digests → sends via Resend → records runs. Idempotent per user/day.
- **Module boundaries** (each independently testable):
  - `lib/env.ts` — the **single** place env is read (Zod-validated). Swapping local↔prod touches only env values.
  - `lib/supabase/{client,server,admin}.ts` — browser, server (cookie-bound), and service-role clients.
  - `lib/prisma.ts` — Prisma client (pooled `DATABASE_URL` at runtime, `DIRECT_URL` for migrations).
  - `lib/stripe.ts` + `services/billing.ts` — Stripe client, checkout/portal, webhook sync, `getEntitlements(userId)`.
  - `services/feeds.ts` — fetch + parse + dedupe + cache source items.
  - `services/digest.ts` — select items, build the digest model, render the email, send, record.
  - `emails/*` — React Email templates (daily digest, welcome, receipts).

## 7. Data Model (Prisma — `public` schema; `auth.users` is Supabase-managed)
- **Profile** (`id uuid PK = auth.users.id`, displayName, avatarUrl, timezone, sendHour `int`, frequency `enum DAILY|WEEKLY` (Free = WEEKLY, Pro = DAILY, gated by entitlement), status `enum ACTIVE|PAUSED`, createdAt, updatedAt). Created on signup via a Postgres trigger on `auth.users` (or in app code on first login).
- **Topic** (catalog: id, slug, name, description). **Source** (catalog: id, topicId, name, feedUrl, homepageUrl, active). Public read.
- **UserTopic** (userId, topicId) — m:n selections. **UserSource** (id, userId, feedUrl, title, active) — Pro custom feeds.
- **ContentItem** (id, sourceId, guid, title, url, summary, author, publishedAt, fetchedAt) — cached feed items; unique (sourceId, guid) for dedupe; reused across users.
- **DigestRun** (id, userId, runDate `date`, status `enum PENDING|SENT|FAILED|SKIPPED`, itemCount, resendEmailId, error, createdAt, sentAt) — unique (userId, runDate) for idempotency.
- **DigestItem** (id, digestRunId, title, url, sourceName, summary, publishedAt) — snapshot of what was sent.
- **BillingCustomer** (userId unique, stripeCustomerId). **BillingSubscription** (userId, stripeSubscriptionId, priceId, status, plan `enum FREE|PRO`, currentPeriodEnd, cancelAtPeriodEnd) — synced from webhooks; source of truth for entitlements.

**RLS:** every user-owned table allows a row only when `auth.uid() = user_id` (read/write); catalog tables are public-read; **all writes from the cron/aggregation pipeline use the service-role key** (bypasses RLS). RLS policies live in `supabase/migrations/*` (SQL), schema/tables in Prisma migrations.

## 8. Environment & Swappability (the core requirement)
**Principle:** *Same code, different env.* Only `lib/env.ts` reads `process.env`; everything else imports from it. Switching local↔prod is **env values only — zero code changes.**

**Local dev (`.env.local`, values from `supabase start`):**
```
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<local anon key>
SUPABASE_SERVICE_ROLE_KEY=<local service-role key>
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres   # local Postgres (direct; no pooler locally)
DIRECT_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres
```
**Production (Vercel env, hosted Supabase):**
```
NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
SUPABASE_SERVICE_ROLE_KEY=<service-role key>
DATABASE_URL=postgresql://postgres.<ref>:<pwd>@<region>.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1   # Supavisor transaction pooler
DIRECT_URL=postgresql://postgres.<ref>:<pwd>@<region>.pooler.supabase.com:5432/postgres   # direct, for migrations
```
**Shared (both):** `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_PRICE_PRO_MONTHLY`, `STRIPE_PRICE_PRO_YEARLY`, `RESEND_API_KEY`, `EMAIL_FROM`, `CRON_SECRET`, `NEXT_PUBLIC_APP_URL`.

A committed `.env.example` documents every variable. Prisma uses `DATABASE_URL` at runtime and `DIRECT_URL` for `prisma migrate`. (Appendix A documents an optional fully-Supabase-free local mode.)

## 9. Key Flows
- **Auth:** `@supabase/ssr` cookie sessions; middleware protects `/dashboard/*`; profile row ensured on first authenticated request.
- **Profile/interests:** Server Actions (Zod-validated) write via Prisma; avatar upload to Supabase Storage with a signed policy.
- **Billing:** "Upgrade" → Server Action creates a **Checkout Session** (subscription mode) → redirect; "Manage" → **Customer Portal** session. Entitlements always read from `BillingSubscription` (synced by webhook), never from the redirect.
- **Webhooks (`POST /api/stripe/webhook`):** verify signature with **raw body**; handle `checkout.session.completed`, `customer.subscription.created|updated|deleted`, `invoice.paid|payment_failed`; idempotent upserts into billing tables.
- **Aggregation + send (cron):** pg_cron hourly → `/api/cron/dispatch` (Bearer `CRON_SECRET`) → find users where local hour == send hour, status ACTIVE, entitled → ensure feeds fresh (`services/feeds`) → pick top-N recent items per selection → render + send (`services/digest`) → write `DigestRun`/`DigestItem`; skip if a run for (user, date) already SENT.

## 10. Email System
- **React Email** templates compiled to HTML; **Resend** for delivery. Templates: **Daily Digest** (grouped by topic, item title/source/summary/link, unsubscribe + manage links in footer), **Welcome**, **Subscription receipt/changed**, **Payment failed**. Plain-text fallback auto-generated. From-address + domain verified in Resend (DKIM/SPF). One-click **List-Unsubscribe** header + footer link maps to pause.

## 11. Payments (Stripe) detail
- **Plans:** Free (default; e.g., 1 topic, weekly cap, no custom sources) and **Pro** (monthly + yearly prices; unlimited topics, daily, custom feeds). Price IDs in env.
- **Entitlements:** `getEntitlements(userId)` returns `{ plan, maxTopics, allowCustomSources, dailyAllowed }` derived from `BillingSubscription.status/plan`; enforced in UI + Server Actions + cron.
- **Local testing:** Stripe **test mode** + `stripe listen --forward-to localhost:3000/api/stripe/webhook`.

## 12. Scheduling (Supabase pg_cron)
- A migration enables `pg_cron` and schedules an **hourly** job that issues an HTTP POST (via `pg_net`) to `/api/cron/dispatch` with the `CRON_SECRET`. Hourly granularity honors per-user timezones/send hours. **Alternative documented:** Vercel Cron (1 job free) or an external cron pinging the same endpoint — interchangeable because the endpoint is the contract.

## 13. Security & Privacy
- **RLS** on every user table; **service-role key only server-side** (never in `NEXT_PUBLIC_*`).
- Stripe **webhook signature** verification (raw body); **`CRON_SECRET`** bearer on the dispatch endpoint.
- **Zod** validation on all inputs/Server Actions; **rate-limit** auth + "add custom feed" + "send test".
- Secrets only in env (`.env*` git-ignored; `.env.example` committed). SSRF guard on user-supplied feed URLs (allowlist scheme/host, block private ranges).
- Compliance: unsubscribe/List-Unsubscribe, data export/delete on account deletion (cascade).

## 14. Project Structure
```
upwork-project1/
  PRD_ProfileEmail.md   README.md   .env.example   .gitignore
  package.json  next.config.ts  tsconfig.json  tailwind.config.ts  prisma.config.ts
  prisma/            schema.prisma  migrations/  seed.ts
  supabase/          config.toml  migrations/ (RLS, pg_cron)  seed.sql
  emails/            daily-digest.tsx  welcome.tsx  receipt.tsx
  src/
    app/             (marketing)  (auth)/sign-in,sign-up  dashboard/{profile,topics,sources,billing,history}
                     api/stripe/webhook  api/cron/dispatch  api/stripe/checkout  api/stripe/portal
    components/      ui/ (shadcn)  dashboard/  marketing/
    lib/             env.ts  prisma.ts  supabase/{client,server,admin}.ts  stripe.ts  resend.ts  utils.ts
    services/        feeds.ts  digest.ts  billing.ts  profile.ts
    types/           index.ts
  tests/             unit/ (vitest)  e2e/ (playwright)
  .github/workflows/ ci.yml
```

## 15. Testing Strategy
- **Unit (Vitest):** feed parse/dedupe, digest item selection, entitlement gating, timezone "is-due" logic, webhook event reducers.
- **E2E (Playwright):** sign-up → set profile/topics → upgrade (Stripe test) → preview digest → pause. Mock outbound email/feeds.
- **Webhook/cron:** signature-rejection test; idempotency test (double-deliver → one run).
- Targets: green CI, no type errors, Lighthouse a11y/perf ≥ 90 on landing + dashboard.

## 16. CI/CD & Deployment
- **GitHub Actions:** install → typecheck → lint → unit tests → `prisma validate` → build (+ optional Playwright on PR).
- **Deploy:** Vercel (app, env vars set in dashboard) + hosted Supabase (push Prisma migrations via `DIRECT_URL`, apply `supabase/migrations` for RLS + pg_cron, configure Storage bucket). `DEPLOY.md` documents exact steps + the env swap.

## 17. Milestones (6 weeks)
- **W1 — Foundation:** scaffold Next 16 + TS + Tailwind v4 + shadcn; Supabase CLI local; Prisma schema + first migration + seed; `lib/env` (Zod); Supabase Auth (sign up/in/out, reset, protected dashboard). *Exit: local login works on `supabase start`.*
- **W2 — Profile & interests:** profile form (+ avatar→Storage), topic/source catalog + selections, RLS policies, custom-source add (Pro-gated stub). *Exit: a user configures a full profile.*
- **W3 — Content & email:** feed fetch/parse/dedupe/cache, digest builder, React Email daily template, "preview/send test" endpoint via Resend. *Exit: on-demand digest email arrives.*
- **W4 — Billing:** Stripe products/prices, Checkout, Customer Portal, webhook sync, entitlements gating across UI/actions. *Exit: upgrade/downgrade reflected in features.*
- **W5 — Scheduling & reliability:** pg_cron → dispatch → per-timezone send; idempotency; history view; retries + failure logging. *Exit: scheduled daily send works end to end.*
- **W6 — Polish & ship:** landing page, empty/loading/error states, a11y pass, Vitest + Playwright, GitHub Actions CI, deploy to Vercel + hosted Supabase, `README`/`DEPLOY`. *Exit: live, env-swapped to prod.*

## 18. Acceptance Criteria / Definition of Done
- Fresh clone runs locally with only `supabase start` + `npm run dev` (no cloud accounts needed for core dev).
- Switching to production is **env-only** (no code changes), verified by a documented checklist.
- Auth, profile, interests, billing (test mode), aggregation, scheduled send, history, pause/unsubscribe all function end to end.
- RLS enforced (cross-user access denied); Stripe webhook + cron are idempotent and authenticated.
- CI green; typecheck/lint clean; key flows covered by tests; a11y/perf targets met.

## 19. Risks & Mitigations
- **Per-timezone scheduling complexity** → hourly cron + stored `sendHour`/`timezone`, compute "is due" in UTC; idempotent runs.
- **Feed flakiness/abuse (SSRF)** → cache + timeouts + retries; URL allowlist/private-range block on custom feeds.
- **Serverless DB connections** → Supavisor transaction pooler + `connection_limit=1` (`DATABASE_URL`), migrations via `DIRECT_URL`.
- **Email deliverability** → verified domain (DKIM/SPF), unsubscribe headers, warm-up; sandbox in dev.
- **Stripe edge cases** → rely on webhooks (not redirects); handle trial/cancel/past_due; replay-safe handlers.

## 20. Future Enhancements (post-MVP)
AI summarization/personalized ranking (swappable LLM provider — parallels the DB swap), weekly/custom cadences, more channels (SMS/push), shareable web archive of digests, team plans, analytics (open/click), i18n, native mobile app.

## Appendix A — Optional "no-Supabase-locally" mode
For a fully Supabase-free local setup: point `DATABASE_URL`/`DIRECT_URL` at a bare Docker Postgres and switch the auth adapter to **Auth.js (NextAuth) Credentials/Email** (kept behind the same `services`/`lib/supabase` interface). Documented as an alternative; the **chosen** path is Supabase-native + local CLI (which itself runs a local PostgreSQL).

## Appendix B — Command cheat-sheet
```
npx create-next-app@latest        # Next 16, TS, Tailwind, App Router
npx shadcn@latest init
supabase init && supabase start   # local stack (Postgres 54322, Studio 54323, API 54321)
npx prisma migrate dev            # uses DIRECT_URL
npx prisma db seed                # topics/sources catalog
stripe listen --forward-to localhost:3000/api/stripe/webhook
npm run dev                       # http://localhost:3000
npm run test  /  npm run test:e2e
```
