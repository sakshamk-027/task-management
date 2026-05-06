# Stride frontend

Next.js 15 (App Router) + TypeScript + Tailwind CSS + `@dnd-kit` for the kanban drag-drop.

## Setup

```bash
cd frontend
npm install
cp .env.example .env.local       # NEXT_PUBLIC_API_URL=http://localhost:8000
npm run dev
```

Open http://localhost:3000.

## Pages

- `/login`, `/signup` — auth
- `/dashboard` — overview (open / overdue / by-status)
- `/projects` — projects list, create new
- `/projects/[id]` — kanban board with drag-drop, members management

## Auth

JWT in `localStorage` under `stride_token`, sent as `Authorization: Bearer <token>` on every request via the wrapper in `src/lib/api.ts`.
