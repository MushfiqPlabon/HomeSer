# HomeSer

Unified monorepo for the **HomeSer** household services marketplace (`backend/` + `frontend/`).

## Live Demo

- **Web App (Netlify):** https://home-ser.netlify.app
- **API / Swagger UI (Vercel):** https://home-ser.vercel.app/api/schema/swagger-ui/
- **API Health Check:** https://home-ser.vercel.app/health/

### Demo Credentials

Use these accounts on the live demo (or locally after `make seed`):

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@example.com` | `AdminPass123!` |
| **Service Provider** | `rahman@example.com` | `Rahman123!` |
| **Service Provider** | `ahmed@example.com` | `Ahmed123!` |
| **Customer** | `aktera@example.com` | `Aktera123!` |
| **Customer** | `mahmud@example.com` | `Mahmud123!` |

> Note: Demo accounts are shared across visitors on the live portfolio site. Please avoid changing their passwords or deleting seeded records.

## Architecture

- **`backend/`**: Django 6.1 + Django REST Framework 3.18 + SimpleJWT + `drf-spectacular` (OpenAPI 3) + PostgreSQL 17 + Redis 7 (`uv`-managed).
- **`frontend/`**: React 19 + TypeScript (strict) + Vite 8 + Tailwind CSS v4 + React Router + Redux Toolkit / RTK Query + React Hook Form + Zod v4 + Biome v2 + Vitest (`bun`-managed).
- **Local Infrastructure (`docker-compose.yml`)**: PostgreSQL 17 (`db`), Redis 7 (`redis`), Mailpit (`mailpit` SMTP + Web UI), live-reloading Django (`backend`), and Vite dev server (`frontend`) proxying `/api` and `/media`.

## Quick Start (Docker)

```bash
cp .env.example .env
make up        # Build and start db, redis, mailpit, backend, frontend
make seed      # Seed demo accounts, categories, services, sample order & reviews
```

Optional root `.env.backend` and `.env.frontend` overrides layer automatically over `.env.docker` defaults in both Docker Compose and non-Docker runs.

Services:
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000/api/
- Swagger UI: http://localhost:8000/api/schema/swagger-ui/
- Health Check: http://localhost:8000/health/
- Mailpit Inbox (password resets & order emails): http://localhost:8025

## Common Commands

```bash
make test          # Run backend pytest & frontend Vitest suites inside Docker
make lint          # Run Ruff, Biome, and TypeScript checks
make schema        # Validate OpenAPI schema (0 warnings / 0 errors)
make build         # Verify production Vite bundle & Django system checks
make reset         # Wipe volumes, rebuild, migrate, and re-seed demo data
make down          # Stop containers
```

## Deployment

- **Backend (Vercel):** Set **Root Directory** to `backend` (see [backend/README.md](backend/README.md)).
- **Frontend (Netlify):** Set **Base directory** to `frontend` and `VITE_API_BASE_URL` to your Vercel backend `/api` URL (see [frontend/README.md](frontend/README.md)).
- Both `backend/vercel.json` and `frontend/netlify.toml` also work directly if you deploy from the standalone subtree repos after `make push-subtrees`.

## Git Subtree Workflow (Syncing Original Repos)

`backend/` and `frontend/` were imported with full commit history (`git subtree add` without `--squash`). Keep backend-only code inside `backend/` and frontend-only code inside `frontend/`.

Push updates back to the original standalone repositories:

```bash
make push-backend    # git subtree push --prefix=backend backend-origin main
make push-frontend   # git subtree push --prefix=frontend frontend-origin main
make push-subtrees   # Push both
```
