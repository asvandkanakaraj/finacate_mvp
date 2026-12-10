# Finacate — B2B Campus Financial Capability MVP (Vercel + Supabase Architecture)

**Core Brand Idea:** *Know what comes next.*  
**Product Philosophy:** *Financial understanding before financial action.*

Finacate is an institutional (B2B) financial literacy platform for college students and young adults. It guides learners progressively through foundational financial concepts, comprehension-verified assessments, guided real-world financial decision scenarios, and an educator cohort dashboard.

---

## 1. Cloud Architecture (Vercel + Supabase Only)

Finacate runs **without any separately hosted FastAPI server**:

```text
Vercel Hosted Frontend (React 19 + TypeScript + Vite 8)
        │
        │  @supabase/supabase-js (VITE_SUPABASE_URL + VITE_SUPABASE_PUBLISHABLE_KEY)
        ▼
Supabase Cloud Platform
  ├── Supabase Auth (Institutional Student & Educator Sessions)
  ├── PostgreSQL + Strict Row Level Security (RLS scoped to auth.uid())
  ├── PostgreSQL RPC Functions (Prerequisite unlocking, non-downgrading mastery & XP)
  └── Supabase Edge Functions (Server-side 56-question grading & B2B member provisioning)
```

- **Zero Separate Backend Server Required at Runtime:** `backend/` is retained in the repository solely as historical reference; `frontend/` communicates exclusively with Supabase and falls back gracefully to `Local Demo Mode` (`localStorage`) when offline or before campus login.

---

## 2. Folder Structure

```text
MVP/
├── frontend/                              # React 19 + Vite 8 + TypeScript + Tailwind CSS v4 (Deploy Root on Vercel)
│   ├── public/brand/                      # Official Finacate logo & icon assets
│   ├── src/
│   │   ├── lib/supabaseClient.ts          # Centralized Supabase client + secret-key leak guard
│   │   ├── services/finacateSupabaseService.ts  # Auth, RLS queries, Postgres RPCs & Edge Function calls
│   │   ├── domain/learningRules.ts        # Pure prerequisite & non-downgrading mastery rules
│   │   ├── context/FinacateContext.tsx    # App state, Supabase Auth sync & local demo fallback
│   │   ├── pages/                         # All 8 screens (Login, Home, Roadmap, Lesson, Quiz, Practice, Profile, Educator)
│   │   ├── components/                    # InteractivePracticeWidget (6 calculators) & DesignSystem
│   │   ├── data/                          # Static 6-academy / 14-topic curriculum & 4 decision scenarios
│   │   └── __tests__/finacate-e2e.test.tsx# 15 Vitest E2E, Auth, RLS/RPC, Edge Function & security tests
│   ├── vercel.json                        # Vercel SPA rewrite configuration
│   ├── .env.example                       # Committed frontend env template
│   └── package.json
│
├── supabase/                              # Supabase SQL Migrations & Edge Functions
│   ├── config.toml
│   ├── migrations/
│   │   ├── 000_preflight_inspect.sql
│   │   ├── 2026121001_schema_and_rls.sql
│   │   ├── 2026121002_learning_and_auth_rpcs.sql
│   │   ├── 2026121003_seed_catalog_and_demo_cohort.sql
│   │   └── ALL_IN_ONE_SUPABASE_MIGRATION.sql
│   └── functions/
│       ├── _shared/                       # CORS & trusted 56-question server-side answer key
│       ├── submit-assessment/index.ts     # Server-side quiz grading Edge Function
│       └── provision-campus-member/index.ts # Educator-authorized B2B account provisioning
│
├── backend/                               # Reference-only FastAPI archive (not used at runtime)
├── .gitignore
└── README.md
```

---

## 3. Environment Variables (`frontend/.env` & Vercel)

Only two frontend environment variables are used:

```dotenv
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<your_sb_publishable_or_anon_public_key>
```

> **Security Rule:** Never place `SUPABASE_SERVICE_ROLE_KEY` or `sb_secret_*` keys in `frontend/.env` or Vercel Environment Variables. `supabaseClient.ts` actively detects and blocks privileged keys in browser builds.

---

## 4. Supabase Database & Auth Setup

1. Open **Supabase Dashboard → SQL Editor → New query**.
2. Run `supabase/migrations/000_preflight_inspect.sql` (read-only) to confirm no conflicting legacy tables exist.
3. Run `supabase/migrations/ALL_IN_ONE_SUPABASE_MIGRATION.sql` (or run `2026121001`, `2026121002`, and `2026121003` in order).
4. In **Supabase Dashboard → Authentication → Providers → Email**, disable public self-signups if desired, and under **Authentication → Users → Add user** (check *Auto Confirm User*), create demo campus logins matching the seeded roster:
   - **Student:** `alex.mathew@demo.finacate.edu`
   - **Educator:** `faculty@demo.finacate.edu`
   On first sign-in, `public.resolve_authenticated_member()` automatically links `auth_user_id = auth.uid()` to the pre-enrolled campus record.
5. *(Optional Edge Functions)* Deploy Edge Functions with the Supabase CLI when ready:
   ```bash
   npx supabase functions deploy submit-assessment
   npx supabase functions deploy provision-campus-member
   ```
   *(Even before Edge Functions are deployed, `submitAssessment` seamlessly uses the transactional `submit_topic_assessment` PostgreSQL RPC.)*

---

## 5. Local Development & Testing

```powershell
cd d:\Finacate\MVP\frontend
npm install
npm run dev          # Opens http://localhost:5173 (no FastAPI server needed)
```

Verification suite:
```powershell
cd d:\Finacate\MVP\frontend
npx tsc -b
npm run build
npm test -- --run
npm run lint
```

---

## 6. Deploying to Vercel

- **Root Directory:** `frontend`
- **Framework Preset:** `Vite`
- **Node.js Version:** `22.x`
- **Install Command:** `npm install`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variables:** `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (no `VITE_API_BASE_URL` or external backend required).
