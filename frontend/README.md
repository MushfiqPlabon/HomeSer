# HomeSer Frontend (`frontend/`)

React 19 + TypeScript + Vite + Tailwind CSS v4 + RTK Query web application.

## Local Development (Without Docker)

```bash
bun install
bun run dev
```

Vite serves on `http://localhost:3000` and proxies `/api` and `/media` to `http://127.0.0.1:8000` (overridable via `VITE_PROXY_TARGET`).

## Checks

```bash
bun run lint
bun run typecheck
bun run test:run
bun run build
```

## Vercel Deployment

Set the Vercel project **Root Directory** to `frontend`. Set `VITE_API_BASE_URL` to your deployed backend `/api` URL. `vercel.json` routes all SPA paths to `/index.html` while preserving static assets.
