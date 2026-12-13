# HomeSer Backend (`backend/`)

Django 6.1 + Django REST Framework API for HomeSer.

## Local Development (Without Docker)

```bash
cp .env.example .env
uv sync
DEBUG=True uv run python manage.py migrate
DEBUG=True uv run python manage.py seed_demo
DEBUG=True uv run python manage.py runserver
```

- Uses SQLite + `LocMemCache` + console email backend automatically when `DATABASE_URL`, `REDIS_URL`, and `EMAIL_HOST` are unset.
- `SSLCOMMERZ_MOCK=True` enables offline checkout/payment completion via `POST /api/payments/mock-complete/<order_id>/`.

## Checks

```bash
uv run ruff check .
uv run pytest
DEBUG=True uv run python manage.py spectacular --validate --fail-on-warn --file /tmp/schema.yml
```

## Vercel Deployment

Set the Vercel project **Root Directory** to `backend`. `vercel.json` serves `homeser/wsgi.py`. Required production env vars: `SECRET_KEY`, `DATABASE_URL`, `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `FRONTEND_URL`, `BACKEND_URL` (and optionally `REDIS_URL`, `CLOUDINARY_URL`, `EMAIL_HOST`).
