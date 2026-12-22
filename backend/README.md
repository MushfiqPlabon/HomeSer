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

Set the Vercel project **Root Directory** to `backend` (or deploy the standalone `homeser-backend-drf` subtree repo). `vercel.json` enables Vercel's native Django preset (`uv.lock` install, WSGI auto-discovery from `homeser.settings`, and automatic `collectstatic` served from CDN).

Required production env vars in Vercel: `DEBUG=False`, `SECRET_KEY`, `DATABASE_URL` (Neon pooled URL recommended), `ALLOWED_HOSTS`, `FRONTEND_URL` (your Netlify URL), `BACKEND_URL` (your Vercel URL), `CORS_ALLOWED_ORIGINS` (your Netlify URL). Optional: `CSRF_TRUSTED_ORIGINS`, `REDIS_URL`, `CLOUDINARY_URL`, `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USE_TLS`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`, `DEFAULT_FROM_EMAIL`, `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASS`, `SSLCOMMERZ_IS_SANDBOX`, `SSLCOMMERZ_MOCK`.

After first deploy (or schema updates), run migrations against your production `DATABASE_URL`:

```bash
uv run python manage.py migrate --noinput
uv run python manage.py seed_demo  # optional demo data
```
