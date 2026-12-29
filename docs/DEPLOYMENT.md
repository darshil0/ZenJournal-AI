# Deployment Guide

ZenJournal AI supports two deployment models: **full-stack Node hosting** (with live `/api/ai/*` Gemini proxy routes) and **static frontend hosting** (e.g., GitHub Pages).

## Prerequisites

- **Node.js `22.12+`** (required by Vitest 5, GitHub Actions CI, and `npm start` executing `node server.ts` directly)
- **npm** (CI uses `npm ci` with `package-lock.json`; `bun.lock` is also present)

## Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `GEMINI_API_KEY` | Server-only Gemini API key read by `server.ts` | No (AI features only) | Unset |
| `APP_URL` | Hosted application URL (injected automatically in hosted environments) | No | Unset |
| `PORT` | Express server listen port | No | `3000` |
| `HOST` | Express server bind host (set `127.0.0.1` for localhost-only binding) | No | `0.0.0.0` |
| `VITE_BASE_PATH` | Public base path for static subdirectory builds (e.g., `/ZenJournal-AI/`) | No | `/` |
| `DISABLE_HMR` | Set to `true` to disable Vite HMR in standalone Vite configs | No | Unset |

## Full-Stack Hosting (Node.js)

1. Configure `GEMINI_API_KEY` in your host's server secrets panel (or `.env` for local runs).
2. Run verification and build:
   ```bash
   npm ci
   npm run lint
   npm test
   npm run build
   ```
3. Start the production server:
   ```bash
   NODE_ENV=production npm start
   ```
   `server.ts` serves both static assets from `dist/` (with SPA fallback) and the `/api/ai/*` proxy endpoints.

## Dev Server & Vite 6 Middleware Mode

In development (`npm run dev` → `tsx server.ts`), `server.ts` mounts Vite 6 in `middlewareMode: true` with `hmr: false` and `ws: false`, and patches `/@vite/client` to remove `transport.connect(createHMRHandler(handleMessage))` while keeping all Vite client exports intact. This prevents unhandled `WebSocket closed without opened` rejections behind reverse proxies that do not forward HMR WebSockets.

## GitHub Pages (Static Frontend)

[`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml) runs on pushes to `main` (and manual dispatch):

1. Uses `node-version: 22`.
2. Runs `npm ci`, `npm run lint`, and `npm test`.
3. Builds `./dist` with `VITE_BASE_PATH=/ZenJournal-AI/` and **no** `GEMINI_API_KEY`.
4. Uploads and deploys `./dist` via GitHub Pages.

On static hosts, all local-first features (journaling, voice dictation, 2027 Vision Board, Habits, Vault Encryption, Import/Export, Prompt Library, Reflection Timer, and local Analytics) run fully in the browser; live `/api/ai/*` routes require a Node host running `server.ts`.

## Service Worker (`public/sw.js`)

Cache name: `zenjournal-v2`.
- Dynamically resolves `BASE_PATH` from its script URL so both `/` and `/ZenJournal-AI/` work cleanly.
- Deletes older `zenjournal-*` caches during `activate`.
- Skips `/api/` and cross-origin requests.
- Uses **network-first** for HTML navigations and **stale-while-revalidate** for static JS/CSS/image assets.

See [../DEPLOYMENT_FIX.MD](../DEPLOYMENT_FIX.MD) for the original GitHub Pages blank-screen fix notes.
