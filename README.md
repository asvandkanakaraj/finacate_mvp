# Finacate — B2B Campus Financial Capability MVP

**Core Brand Idea:** *Know what comes next.*  
**Product Philosophy:** *Financial understanding before financial action.*

Finacate is an institutional (B2B) financial literacy platform for college students and young adults. It guides learners progressively through foundational financial concepts, comprehension-verified assessments, guided real-world financial decision scenarios, and an educator cohort dashboard.

---

## 1. Project Architecture

Finacate is organised into two clean, decoupled folders inside the repository root:

```text
React + TypeScript Frontend (http://localhost:5173)
        │
        │  REST JSON requests via frontend/src/services/apiClient.ts
        ▼
Python + FastAPI Backend (http://localhost:8000)
        │
        │  Server-side PostgREST HTTPS calls using SUPABASE_SERVICE_ROLE_KEY
        ▼
Supabase PostgreSQL Database (8 MVP tables + Row Level Security)
```

- **Static Curriculum in Code:** All 6 Academies, 14 Topics, 98 Lesson Steps, 56 Assessment Questions, 6 In-Lesson Financial Calculators, and 4 Guided Decision Scenarios live as version-controlled TypeScript/Python catalogs so curriculum content works out of the box without duplicating static lesson copy into dozens of database tables.
- **Safe Progressive Persistence:**
  - When `backend/.env` has **no Supabase credentials yet**, both servers start cleanly. FastAPI reports `"supabase_state": "unconfigured"` on `GET /health`, and the React app runs seamlessly using local browser state (`localStorage`).
  - Once you paste your Supabase credentials into `backend/.env` and run the SQL migrations in `backend/migrations/`, `GET /health` reports `"supabase_state": "connected_ready"` and the React app automatically hydrates and persists student progress, quiz attempts, decision scenario attempts, and cohort pathway assignments to Supabase PostgreSQL.

---

## 2. Folder Structure

```text
MVP/
├── frontend/                              # React 19 + Vite + TypeScript + Tailwind CSS v4
│   ├── public/brand/                      # Official Finacate logo & icon assets
│   ├── src/
│   │   ├── pages/                         # All 8 application screens (1 file per screen)
│   │   │   ├── LoginPage.tsx              # B2B campus sign-in (D2C locked)
│   │   │   ├── StudentHomePage.tsx        # Student Home & daily guidance
│   │   │   ├── LearnRoadmapPage.tsx       # 6-Academy visual learning roadmap
│   │   │   ├── LessonPage.tsx             # 8-step interactive lesson reader
│   │   │   ├── AssessmentPage.tsx         # 4-question comprehension assessment
│   │   │   ├── DecisionPracticePage.tsx   # Guided Financial Decision Scenarios
│   │   │   ├── ProfilePage.tsx            # Mastery transcript, milestones & status
│   │   │   └── EducatorPage.tsx           # Single-page Institutional Cohort Dashboard
│   │   ├── components/
│   │   │   ├── learning/InteractivePracticeWidget.tsx  # 6 in-lesson calculators
│   │   │   └── ui/DesignSystem.tsx        # Shared Buttons, Cards, Badges, Modals
│   │   ├── domain/learningRules.ts        # Pure prerequisite & non-downgrading mastery rules
│   │   ├── services/apiClient.ts          # Central API client reading VITE_API_BASE_URL
│   │   ├── context/FinacateContext.tsx    # App state, local persistence & FastAPI sync
│   │   ├── data/                          # Static 14-topic curriculum, scenarios & demo seed
│   │   ├── types/finacate.ts              # Domain TypeScript types
│   │   └── __tests__/finacate-e2e.test.tsx# Automated Vitest end-to-end & rule tests
│   ├── .env.example                       # Committed frontend env template
│   ├── .env                               # Local git-ignored frontend env file
│   ├── package.json
│   └── vite.config.ts
│
├── backend/                               # Python + FastAPI backend
│   ├── app/
│   │   ├── main.py                        # FastAPI app factory, CORS & router wiring
│   │   ├── api/                           # Route handlers (health.py, students.py, educator.py)
│   │   ├── core/                          # Settings (config.py) & Supabase client (supabase.py)
│   │   ├── models/curriculum_catalog.py   # Static 14-topic prerequisite & scenario metadata
│   │   ├── schemas/api_schemas.py         # Pydantic request/response contracts
│   │   └── services/                      # learning_rules.py & finacate_service.py
│   ├── migrations/                        # Versioned SQL scripts for Supabase SQL Editor
│   │   ├── 000_preflight_inspect.sql      # Read-only check for existing public tables
│   │   ├── 001_finacate_mvp_schema.sql    # 8 core tables + Row Level Security (RLS)
│   │   └── 002_seed_demo_cohort.sql       # Idempotent Finacate Demo College & cohort seed
│   ├── tests/test_backend.py              # Pytest suite verifying health, rules & endpoints
│   ├── .env.example                       # Committed backend env template
│   ├── .env                               # Local git-ignored backend env file
│   └── requirements.txt
│
├── .gitignore
└── README.md
```

---

## 3. Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons, Vitest + React Testing Library, Oxlint |
| **Backend** | Python 3.11+ (verified on Python 3.14), FastAPI, Uvicorn, Pydantic Settings, HTTPX, Pytest |
| **Database** | Supabase PostgreSQL (PostgREST + Row Level Security) |

---

## 4. Prerequisites

- **Node.js** `20+` and **npm** `10+`
- **Python** `3.11+` (on Windows, use the `py` launcher if `python` opens the Microsoft Store alias)
- An existing **Supabase** project (optional for local demo mode; required for cloud database persistence)

---

## 5. Frontend Setup

Open a terminal in `frontend/`:

```powershell
cd frontend
npm install
```

Check `frontend/.env` (created from `frontend/.env.example`):

```dotenv
VITE_API_BASE_URL=http://localhost:8000
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

---

## 6. Backend Setup

Open a second terminal in `backend/`:

### Windows (PowerShell)
```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt
```

### macOS / Linux
```bash
cd backend
python3 -m venv .venv
./.venv/bin/pip install -r requirements.txt
```

---

## 7. Environment Variable Setup (Where to Find Your Supabase Keys)

1. Open your existing project in the **Supabase Dashboard**.
2. Go to **Project Settings (gear icon) → Data API**:
   - Copy **Project URL** (looks like `https://xxxxxxxxxxxx.supabase.co`).
   - Paste it into:
     - `frontend/.env` → `VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co`
     - `backend/.env` → `SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co`
3. Go to **Project Settings → API Keys**:
   - Copy the **`anon` / `publishable`** key and paste it into:
     - `frontend/.env` → `VITE_SUPABASE_ANON_KEY=your_anon_public_key`
   - Copy the **`service_role` (secret)** key and paste it **ONLY** into:
     - `backend/.env` → `SUPABASE_SERVICE_ROLE_KEY=your_service_role_secret_key`

> **Security Rule:** Never paste `SUPABASE_SERVICE_ROLE_KEY` into `frontend/.env` or prefix it with `VITE_`. Everything prefixed with `VITE_` is bundled into browser JavaScript, whereas `backend/.env` stays strictly on the Python server. Notice no `DATABASE_URL` password string is required because FastAPI talks to Supabase securely over HTTPS via PostgREST.

---

## 8. Supabase Database Setup (Safe Non-Destructive Migration)

Before running migrations on an existing Supabase project:

1. Open **Supabase Dashboard → SQL Editor → New query**.
2. **Step 1 (Read-Only Preflight Check):** Paste and run `backend/migrations/000_preflight_inspect.sql`.
   - Confirm there are no conflicting tables you wish to keep under the same names (`institutions`, `learning_paths`, `cohorts`, `educators`, `students`, `student_topic_progress`, `assessment_attempts`, `decision_practice_attempts`).
3. **Step 2 (Create 8 Tables + Row Level Security):** Paste and run `backend/migrations/001_finacate_mvp_schema.sql`.
   - Uses `CREATE TABLE IF NOT EXISTS` (never `DROP TABLE`) and enables **Row Level Security (RLS)** on every table so student records are never publicly accessible.
4. **Step 3 (Seed Demo Institution & Cohort):** Paste and run `backend/migrations/002_seed_demo_cohort.sql`.
   - Uses `ON CONFLICT DO NOTHING` to seed `Finacate Demo College`, 3 Learning Paths, `Cohort 2026`, `Alex Mathew`, and 7 cohort classmates.
5. Restart the FastAPI server and open `http://localhost:8000/health` — confirm `"supabase_connected": true` and `"supabase_state": "connected_ready"`.

---

## 9. How to Run Both Servers

Run each server in its own terminal window:

### Terminal 1 — FastAPI Backend (`http://localhost:8000`)
```powershell
cd d:\Finacate\MVP\backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### Terminal 2 — React + Vite Frontend (`http://localhost:5173`)
```powershell
cd d:\Finacate\MVP\frontend
npm run dev
```

### If Either Server Stops
- Press `Ctrl + C` in the affected terminal to clear any hung process, then re-run the command above.
- If port `8000` or `5173` reports "address already in use" on Windows PowerShell, check which PID holds the port with `Get-NetTCPConnection -LocalPort 8000` (or `5173`) and stop that old terminal process before restarting.

---

## 10. Localhost URLs

| Service | URL | Purpose |
|---|---|---|
| **Frontend Application** | `http://localhost:5173` | Student (4-tab) & Educator Cohort experiences |
| **Backend Health Check** | `http://localhost:8000/health` | Verifies FastAPI status & honest Supabase connection state |
| **Interactive API Docs** | `http://localhost:8000/docs` | Swagger UI for all FastAPI endpoints |

---

## 11. Current Demo vs. Connected Functionality

| Capability | Without Supabase Keys (`api_demo_mode`) | With Supabase Keys + Migrations (`supabase_live`) |
|---|---|---|
| **FastAPI `/health` probe** | Connected live (`http://localhost:8000/health`) | Connected live (`supabase_connected: true`) |
| **6 Academies, 14 Topics, 98 Steps, 56 Questions, 6 Calculators** | Static in-app curriculum catalog (100% functional) | Static in-app curriculum catalog (100% functional) |
| **Student Progress, Lesson Steps & Completion** | Persisted in browser `localStorage` | Hydrated from & persisted to `public.student_topic_progress` & `public.students` |
| **Assessment Attempts & Non-Downgrading Mastery** | Computed locally via `learningRules.ts` + `localStorage` | Verified server-side via `learning_rules.py` & stored in `public.assessment_attempts` |
| **Guided Decision Practice Attempts** | Evaluated locally & saved in `localStorage` | Verified server-side & recorded in `public.decision_practice_attempts` |
| **Educator Cohort Dashboard & Pathway Assignment** | Live local sync between Educator & Student views | Reads/updates `public.cohorts` & `public.students` in Supabase |
| **Campus Login (`Student Demo` / `Educator Demo`)** | Simulated B2B demo switcher (no email/OTP needed) | Simulated B2B demo switcher mapped to `stu-alex` & `cohort-fdc-2026` |

---

## 12. Verification Commands & Known Limitations

### Run All Checks
```powershell
# Frontend checks
cd d:\Finacate\MVP\frontend
npx tsc -b
npm run build
npm test -- --run
npm run lint

# Backend checks
cd d:\Finacate\MVP\backend
$env:PYTHONPATH = "d:\Finacate\MVP\backend"
.\.venv\Scripts\pytest.exe -v
```

### Known Limitations
- **Simulated B2B Demo Authentication:** Sign-in uses instant demo role entry (`Alex Mathew` and `Dr. Meera Krishnan`) for frictionless founder demonstrations; institutional SSO / Supabase Auth magic-link login is planned for production onboarding (`students.auth_user_id` and `educators.auth_user_id` columns + RLS policies are already prepared in `001_finacate_mvp_schema.sql`).
- **Reset Demo Data Button:** Resets local browser state immediately; it intentionally does not wipe or overwrite rows in your live Supabase database.
