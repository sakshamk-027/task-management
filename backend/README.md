# Stride backend

FastAPI + SQLAlchemy 2 (async) + PostgreSQL + Alembic, managed by Poetry.
Structure follows the vm-api conventions: domain folders with `router.py` /
`service.py` / `schemas.py`, central router aggregator, async-first DB.

## Layout

```
backend/
├── app/
│   ├── main.py                    # FastAPI app + lifespan + middleware
│   ├── models.py                  # ALL SQLAlchemy models in one file
│   ├── core/
│   │   ├── config.py              # pydantic-settings; the single source of env vars
│   │   ├── database.py            # async engine, get_db dependency
│   │   ├── logging_config.py      # configure_logging()
│   │   └── security.py            # JWT + bcrypt helpers
│   ├── api/routers/routers.py     # central router aggregator (api_router)
│   ├── auth/                      # signup, login, /me, JWT
│   │   ├── router.py
│   │   ├── service.py             # AuthService class (incl. get_current_user)
│   │   └── schemas.py
│   ├── users/                     # /users/search
│   │   ├── router.py
│   │   ├── service.py
│   │   └── schemas.py
│   ├── projects/                  # projects + members + RBAC
│   │   ├── router.py
│   │   ├── service.py
│   │   ├── schemas.py
│   │   └── dependencies.py        # get_membership, require_admin
│   └── tasks/                     # task CRUD + drag-drop status/position
│       ├── router.py
│       ├── service.py
│       └── schemas.py
├── alembic/
│   ├── env.py                     # async-first (asyncio.run + async_engine_from_config)
│   └── versions/
│       └── c0ffee01a5e1_initial_schema.py
├── alembic.ini
├── pyproject.toml
├── .env                           # real env values (gitignored)
├── .env.example
├── dev_start.sh                   # check Postgres → install → migrate → uvicorn
├── dev_stop.sh                    # kill process on $PORT
└── migration.sh                   # alembic upgrade head + log timing
```

## Conventions (mirrored from vm-api)

- **All env vars** live in `Settings` in `app/core/config.py`. Nothing else
  reads `os.environ`. Add a new var? Add it to `Settings`.
- **Models in one file**: `app/models.py`.
- **Domain folders** for each bounded context (`auth`, `users`, `projects`,
  `tasks`). Each has `router.py` (FastAPI endpoints), `service.py`
  (business logic class instantiated as a module-level singleton), and
  `schemas.py` (Pydantic request/response models). Cross-cutting deps go in a
  per-domain `dependencies.py`.
- **Service layer**: routers are thin; they delegate to a service singleton.
  Services own SQLAlchemy queries directly (no separate repo / CRUD layer).
- **Async everywhere**: SQLAlchemy async engine, `AsyncSession`, asyncpg, async
  Alembic env.
- **`is_local`**: `settings.is_local` is true when `ENVIRONMENT` starts with
  `local`. Drives smaller pool, swagger on, no pool recycle.

## Quick start

```bash
# 1) Postgres running locally (one-time)
brew install postgresql@16 && brew services start postgresql@16
createdb stride
psql -d stride -c "CREATE ROLE postgres WITH LOGIN SUPERUSER PASSWORD 'postgres';"

# 2) From backend/, the dev script handles install + migrate + run:
./dev_start.sh

# Or step-by-step:
poetry install
./migration.sh                                      # alembic upgrade head
poetry run uvicorn app.main:app --reload --port 8000
```

API docs (only enabled when `ENVIRONMENT=local`): http://localhost:8000/docs

## Migrations

```bash
# Generate a new migration after model changes:
poetry run alembic revision --autogenerate -m "describe change"

# Apply migrations:
./migration.sh                  # or: poetry run alembic upgrade head

# Roll back one step:
poetry run alembic downgrade -1
```
