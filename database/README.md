# Finacate database

This folder contains the PostgreSQL schema, seed data, and Python database
tools. The FastAPI backend is in `backend/`; the React frontend is not yet
connected to the API.

## Structure

- `migrations/001_initial_schema.sql` creates the relational schema.
- `seeds/001_demo_setup.sql` inserts the demo institution, cohort, and core
  learning path.
- `python/seed_catalog.py` imports the curriculum and illustrative market
  catalog currently defined in `src/data`.

Catalog IDs such as `inst-fdc-01`, `path-core`, `acad-foundations`, and `t-money`
are text keys to preserve the identifiers currently used by the app. User and
transaction records use UUIDs.

## Apply locally

Use PostgreSQL 13 or later and Python 3.10 or later. Create an empty database,
then install the database-layer dependency:

```powershell
python -m pip install -r database/python/requirements.txt
$env:DATABASE_URL = "postgresql://USER:PASSWORD@HOST:5432/finacate"
python database/python/manage_db.py setup
```

The Python runner records applied migration and seed filenames, runs each file
in a transaction, and skips files already applied. Do not edit an applied
migration; add a new numbered migration instead. Keep the real database URL out
of source control.

Other commands:

```powershell
python database/python/manage_db.py migrate
python database/python/manage_db.py seed
python database/python/manage_db.py status
python database/python/seed_catalog.py
```

`manage_db.py` applies each migration or demo seed once and records its
filename in the database. `seed_catalog.py` loads the existing curriculum and
market catalog into PostgreSQL. The tests under `python/tests/` check that the
source catalog can be read and that its IDs refer to existing records.

## Data ownership

- `users.password_hash` stores the Argon2 password hash created by the Python
  provisioning tool; plaintext passwords are never stored.
- `lesson_steps.content` holds the optional lesson-step blocks as JSONB. Keep
  each step's content together, while topic ordering and progress remain
  relational.
- Assessment answer keys are stored in `assessment_questions`. The backend must
  not expose correct answers to a learner before grading.
- `simulation_transactions` is the transaction history; backend operations
  should update it and the account balance/holdings atomically. Use
  `idempotency_key` to prevent duplicate orders on retries.
- XP totals, educator summaries, and portfolio valuations can be derived from
  their underlying records instead of being treated as authoritative copies.

The demo curriculum and market catalog originate in frontend seed data and can
be loaded into PostgreSQL with `seed_catalog.py`. User activity is stored by
the backend in PostgreSQL. Wiring the React frontend to the API remains a
separate integration task.
