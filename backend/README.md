# Finacate Python backend

This is the FastAPI backend for the existing React application. It uses
PostgreSQL and psycopg; it does not introduce another application language or
modify the frontend.

## Setup

1. Create a PostgreSQL database and set `DATABASE_URL`.
2. Install backend dependencies from the repository root:

   ```powershell
   python -m pip install -r backend/requirements.txt
   ```

3. Apply the database schema and base seed:

   ```powershell
   python -m pip install -r database/python/requirements.txt
   python database/python/manage_db.py setup
   python database/python/seed_catalog.py
   ```

4. Provision users through the administrative CLI. Self-registration is not
   exposed because this is an institution-managed product:

   ```powershell
   Set-Location backend
   python -m app.cli create-user --email educator@example.edu --display-name "Demo Educator" --institution-id inst-fdc-01 --role educator
   python -m app.cli create-user --email student@example.edu --display-name "Demo Student" --institution-id inst-fdc-01 --role student --member-code FDC-2026-001 --cohort-id cohort-fdc-2026
   ```

   The CLI prompts for a password and hashes it with Argon2. Student accounts
   receive a virtual grant of INR 100,000 by default; override it with
   `--virtual-grant`.

5. Copy `.env.example` to `.env`, set a unique `JWT_SECRET_KEY` of at least 32
   characters, and start the API from the `backend` directory:

   ```powershell
   uvicorn app.main:app --reload
   ```

   API documentation is available at `http://127.0.0.1:8000/docs`.

Do not commit `.env` or production database credentials. Configure HTTPS and
login rate limiting at the deployment gateway before exposing the API publicly.

## API areas

- `POST /api/v1/auth/login`, `GET /api/v1/auth/me`
- `GET /api/v1/learning/paths`, `GET /api/v1/learning/topics/{topic_id}`
- `GET /api/v1/learning/me/progress`, lesson progress and completion
- `GET /api/v1/assessments/{assessment_id}`, submit graded attempts
- Market instruments and history, scenarios, and watchlist
- `GET /api/v1/portfolio`, virtual orders, and SIP plans/contributions
- Educator cohort reports and learning-path assignment
- Student XP summary, daily tasks, achievements, and notifications
- User notifications and read state
- `GET /health/live` and `GET /health/ready`

Authenticated routes require a bearer token. Educator routes also require an
`X-Institution-ID` header and verify the user's role in that institution.
Assessment answer keys are never returned by the learner-facing assessment
endpoint. Portfolio mutations use database transactions and require an
`Idempotency-Key`.

The schema and demo seed currently establish the institution, cohort, core path,
and market scenarios. `seed_catalog.py` imports the current curriculum, lessons,
assessment answer keys, market instruments, price history, and scenario
adjustments from `src/data`. It is safe to rerun after catalog edits. The React
app is not yet wired to these endpoints; frontend integration is a separate
task.

## Code layout

- `app/api/routes/` defines HTTP endpoints and connects requests to services.
- `app/schemas/` validates request bodies and documents API responses.
- `app/services/` contains the learning, assessment, rewards, and portfolio
  rules, including the SQL operations needed to carry them out.
- `app/repositories/` contains shared database reads, such as user lookups.
- `app/core/` holds settings and password/token helpers.
- `app/db.py` provides a pooled connection to PostgreSQL for each request.
- `tests/` covers route registration and authentication behavior.
