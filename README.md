# Stride — team task manager

A clean, Linear-inspired team task manager: projects, members with per-project
roles, tasks with priorities and due dates, and a kanban board with
drag-and-drop status changes.

| Layer | Stack |
|---|---|
| Backend | FastAPI · SQLAlchemy 2 (async) · PostgreSQL · Alembic · Poetry |
| Frontend | Next.js 15 (App Router) · TypeScript · Tailwind CSS · `@dnd-kit` |
| Auth | JWT (HS256, Bearer in `Authorization` header) |

## Features

- Email + password auth (signup, login, JWT)
- Projects with **per-project role** (admin / member)
- **Invitations**: admin invites by email → invitee sees it on their dashboard → accepts → becomes a member
- Tasks with `status`, `priority`, `assignee`, `due_date`
- **Kanban board** with drag-and-drop between columns and within a column (Linear-style)
- Sidebar shows the current project and your role on it (Admin / Member)
- Dashboard with open / overdue / by-status counts

## Permission model (per project)

| Action | Admin | Member |
|---|:-:|:-:|
| Create project | ✅ (becomes admin automatically) | ✅ (becomes admin of *their* project) |
| Edit / delete project | ✅ owner only for delete | ❌ |
| Send invitation, change roles, remove members | ✅ | ❌ |
| Create / edit / delete *any* task | ✅ | ❌ |
| Update **status / position** of tasks assigned to them (drag-drop) | ✅ | ✅ |
| View board, comment | ✅ | ✅ |

The project creator is automatically the admin AND owner. Owner cannot be
demoted or removed by other admins.

---

## Prerequisites

- **macOS** with Homebrew (the setup steps below assume macOS; adapt as needed)
- **Python 3.11+**
- **Poetry** — install with `pipx install poetry` or `brew install poetry`
- **Node 20+** and **npm**
- **PostgreSQL 14+** running locally (instructions below)
- *(optional)* **pgAdmin** if you'd like a GUI to inspect the database

---

## 1. Set up PostgreSQL (one-time)

```bash
brew install postgresql@16
brew services start postgresql@16

# Create the database and a 'postgres' superuser to match the default .env
createdb stride
psql -d stride -c "CREATE ROLE postgres WITH LOGIN SUPERUSER PASSWORD 'postgres';"
```

Verify:

```bash
psql -U postgres -d stride -c "\dt"
# Should connect (database will be empty until you run migrations).
```

> If your local Postgres user is different from `postgres:postgres`, edit
> `backend/.env` → `DATABASE_URL` to match (e.g. `postgresql+asyncpg://postgres@localhost:5432/stride`).

---

## 2. Backend

```bash
cd backend

# One-shot: install deps, run migrations (only if behind head), start uvicorn
./dev_start.sh
```

That script does the following:

1. Verifies Postgres is listening on `:5432`.
2. Runs `poetry install` (idempotent).
3. Runs `./migration.sh`, which:
   - Reads the current revision (`alembic current`) and the latest revision (`alembic heads`)
   - Prints both 12-char hex IDs
   - **Skips** if already at head
   - Otherwise runs `alembic upgrade head`
4. Starts `uvicorn app.main:app --reload --port 8000`.

API docs (only when `ENVIRONMENT=local`): http://localhost:8000/docs

### Stop / restart

```bash
./dev_stop.sh    # kills whatever is listening on :8000
./dev_start.sh   # restart
```

### Manual commands (if you don't want the helper script)

```bash
cd backend
poetry install
poetry run alembic upgrade head
poetry run uvicorn app.main:app --reload --port 8000
```

### Migrations workflow

After changing a model in `app/models.py`:

```bash
poetry run alembic revision --autogenerate -m "describe change"
./migration.sh                     # apply
```

The migration files use the vm-api convention: `<12-char-hex>_<snake_case_description>.py`.

### Environment variables

All env vars are declared in `app/core/config.py` (via `pydantic-settings`).
Nothing reads `os.environ` directly — add a new var to `Settings` once and it's
available everywhere as `settings.YOUR_VAR`.

`backend/.env` is committed with sane local defaults:

```
ENVIRONMENT=local
DATABASE_URL=postgresql+asyncpg://postgres:postgres@localhost:5432/stride
SECRET_KEY=<random>
ACCESS_TOKEN_EXPIRE_MINUTES=10080
FRONTEND_ORIGIN=http://localhost:3000
```

---

## 3. Frontend

In a **second terminal**:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000.

`.env.local` is committed with `NEXT_PUBLIC_API_URL=http://localhost:8000`. If
your backend runs elsewhere, edit it.

---

## 4. End-to-end smoke test

Open **two browser windows / profiles** so you can sign in as two different users.

1. **User A** — sign up at http://localhost:3000/signup → create a project → kanban board opens.
2. **User B** — sign up in the second window.
3. **User A** → open the project → **Members** → type B's email → **Send invitation**.
4. **User B** → reload dashboard → **Pending invitations** card appears → **Accept**.
5. The project shows up in B's projects list. Click it.
6. **User A** drags a card into another column → it moves.
7. **User A** assigns a card to **B**, then **B** drags that card → status updates.
8. **User B** tries to drag a card *not* assigned to them → backend rejects with 403.

The sidebar shows your role on the current project (Admin / Member) once you're inside the project view.

---

## Project layout

```
stride/
├── backend/                              # FastAPI app
│   ├── app/
│   │   ├── main.py                       # FastAPI + lifespan + CORS + global exception handler
│   │   ├── models.py                     # ALL SQLAlchemy models in one file
│   │   ├── core/
│   │   │   ├── config.py                 # Settings (single source of env vars)
│   │   │   ├── database.py               # async engine + get_db dependency
│   │   │   ├── logging_config.py
│   │   │   └── security.py               # JWT + bcrypt helpers
│   │   ├── api/routers/routers.py        # central router aggregator
│   │   ├── auth/                         # router.py, service.py, schemas.py
│   │   ├── users/                        # router.py, service.py, schemas.py
│   │   ├── projects/                     # router.py, service.py, schemas.py, dependencies.py
│   │   ├── tasks/                        # router.py, service.py, schemas.py
│   │   └── invitations/                  # router.py, service.py, schemas.py
│   ├── alembic/
│   │   ├── env.py                        # async-first
│   │   └── versions/
│   │       ├── c0ffee01a5e1_initial_schema.py
│   │       └── a4d2b1e7f803_add_invitations.py
│   ├── alembic.ini
│   ├── pyproject.toml
│   ├── .env                              # real env values
│   ├── dev_start.sh                      # postgres-check → install → migrate → uvicorn
│   ├── dev_stop.sh                       # kill process on :8000
│   └── migration.sh                      # alembic upgrade head (skips if at head)
└── frontend/
    └── src/
        ├── app/
        │   ├── login/, signup/           # public auth pages
        │   ├── (app)/                    # auth-guarded routes
        │   │   ├── layout.tsx            # sidebar w/ role badge for current project
        │   │   ├── dashboard/page.tsx
        │   │   └── projects/
        │   │       ├── page.tsx          # list + create
        │   │       └── [id]/page.tsx     # kanban board
        │   ├── layout.tsx
        │   └── page.tsx                  # redirects based on auth
        ├── components/
        │   ├── kanban/                   # KanbanBoard, KanbanColumn, TaskCard
        │   ├── TaskModal.tsx
        │   ├── MembersPanel.tsx          # invite by email + manage members
        │   ├── InvitationsCard.tsx       # accept/decline on dashboard
        │   ├── Avatar.tsx
        │   └── PriorityBadge.tsx
        └── lib/
            ├── api.ts                    # typed fetch client
            ├── auth-context.tsx          # JWT in localStorage
            ├── current-project-context.tsx  # drives sidebar role badge
            └── types.ts
```

---

## Database schema

```
users(id, email UNIQUE, password_hash, full_name, created_at, updated_at)

projects(id, name, description, owner_id → users, created_at, updated_at)

project_members(id, project_id → projects, user_id → users, role, joined_at)
  UNIQUE(project_id, user_id)

invitations(id, project_id → projects, invitee_id → users,
            inviter_id → users, role, created_at)
  UNIQUE(project_id, invitee_id)

tasks(id, project_id → projects, title, description,
      status [todo|in_progress|in_review|done],
      priority [low|medium|high|urgent],
      assignee_id → users (nullable),
      created_by → users,
      due_date, position FLOAT, created_at, updated_at)
  INDEX(project_id, status, position)
```

`position` is a `double precision` so we can drop a card between two existing
ones (`(prev + next) / 2`) without renumbering — that's what makes drag-drop
ordering smooth.

---

## API endpoints

```
POST   /api/auth/signup
POST   /api/auth/login
GET    /api/auth/me

GET    /api/users/search?q=<query>

GET    /api/projects
POST   /api/projects
GET    /api/projects/{id}
PATCH  /api/projects/{id}                            # admin
DELETE /api/projects/{id}                            # owner only

GET    /api/projects/{id}/members
PATCH  /api/projects/{id}/members/{user_id}          # admin (change role)
DELETE /api/projects/{id}/members/{user_id}          # admin

POST   /api/projects/{id}/invitations                # admin: send invite by email
GET    /api/projects/{id}/invitations                # admin: list pending
DELETE /api/projects/{id}/invitations/{inv_id}       # admin: cancel
GET    /api/invitations                              # invitee: my pending invites
POST   /api/invitations/{inv_id}/accept              # invitee: accept → become member
POST   /api/invitations/{inv_id}/decline             # invitee: decline

GET    /api/projects/{id}/tasks
POST   /api/projects/{id}/tasks                      # admin
PATCH  /api/tasks/{id}                               # admin OR (assignee → status/position only)
DELETE /api/tasks/{id}                               # admin
```

---

## Troubleshooting

**`Connection refused on :5432`** → Postgres isn't running:
```bash
brew services start postgresql@16
```

**`relation "X" does not exist`** → migrations didn't run:
```bash
cd backend && ./migration.sh
```

**`500 / Something went wrong`** in the browser → look at the **uvicorn terminal**.
The browser only sees a generic 500 because of the global exception handler;
the real Python traceback is in the backend log.

**CORS / preflight errors after editing `main.py`** → fully restart uvicorn,
`--reload` doesn't always re-apply middleware:
```bash
cd backend && ./dev_stop.sh && ./dev_start.sh
```
Then hard-reload the browser (`Cmd+Shift+R`) to clear the cached preflight.

**Drag-drop "doesn't work"** → check Network tab. If `PATCH /api/tasks/{id}`
returns 200, drag works (the modal click after drag is suppressed). If it
fails, see the uvicorn log.
