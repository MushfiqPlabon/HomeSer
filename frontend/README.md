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

## Netlify Deployment

When deploying from the `HomeSer` monorepo, set **Base directory** to `frontend`; when deploying the standalone `homeser-frontend-react` subtree repo, leave Base directory empty. `netlify.toml` installs with `bun install --frozen-lockfile`, runs `bun run build`, publishes `dist`, configures security/cache headers, and rewrites all routes to `/index.html` for React Router.

Set `VITE_API_BASE_URL` in Netlify environment variables to your deployed Vercel backend `/api` URL (e.g. `https://your-backend.vercel.app/api`).
