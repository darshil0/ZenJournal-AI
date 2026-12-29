# ZenJournal AI - Deployment Fix Summary

## Problem
The website wasn't loading on GitHub Pages, showing a blank screen. This was caused by incorrect path configurations for a subdirectory deployment.

## Root Causes
1. **Missing base path in build**: The GitHub Actions workflow wasn't setting `VITE_BASE_PATH` during the build
2. **Service Worker paths**: Service worker was using absolute paths that don't work in subdirectories
3. **Manifest and script paths**: index.html wasn't properly handling relative paths

## Fixes Applied

> For the full current deployment guide (full-stack Node hosting, Vite 6 middleware mode, and service worker v2), see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

### 1. GitHub Actions Workflow (`.github/workflows/deploy.yml`)
- Runs on `node-version: 22` (matching Vitest 5's `>=22.12.0` requirement)
- Runs `npm run lint` (TypeScript check) and `npm test` (Vitest unit tests) before building
- Sets `VITE_BASE_PATH: /ZenJournal-AI/` during `npm run build` with no client-side `GEMINI_API_KEY`
- Deploys `./dist` to GitHub Pages (all local-first features run fully in the browser; live `/api/ai/*` routes require running `server.ts` on a Node host)

### 2. Service Worker (`public/sw.js` — `zenjournal-v2`)
- Dynamically detects `BASE_PATH` from its own URL so caching works on both `/` and `/ZenJournal-AI/`
- Deletes older `zenjournal-*` caches during `activate`
- Bypasses `/api/` and cross-origin requests
- Uses network-first for HTML navigations (preventing stale blank deployments) and stale-while-revalidate for static assets

### 3. Index HTML (`index.html`)
- Uses relative paths and a safe DOM-based startup fallback gated by `data-mounted="true"`
- Maintains theme initialization, manifest link, and synced metadata tags

### 4. Vite Config (`vite.config.ts`)
- Reads `VITE_BASE_PATH` from environment with `/` fallback for local development
- Uses function-based `manualChunks` (`editor`, `motion`, `ui-utils`, `react-vendor`) for clean bundle splitting alongside `React.lazy` for secondary views and modals

## Deployment Steps

1. **Copy these files to your repository**:
   - `.github/workflows/deploy.yml`
   - `public/sw.js`
   - `index.html`
   - `vite.config.ts`

2. **Commit and push to main branch**:
   ```bash
   git add .github/workflows/deploy.yml public/sw.js index.html vite.config.ts
   git commit -m "Fix: Resolve blank screen on GitHub Pages deployment"
   git push origin main
   ```

3. **Wait for GitHub Actions to complete**:
   - Go to your repository → Actions tab
   - Watch the "Deploy to GitHub Pages" workflow
   - Should complete successfully in 2-3 minutes

4. **Verify deployment**:
   - Visit: https://[your-username].github.io/ZenJournal-AI/
   - Should now load properly with all assets

## Local Development
To test locally, run:
```bash
npm run dev
```

The app will run on `http://localhost:3000` with base path `/` (root).

## Testing Production Build Locally
To test the production build with the GitHub Pages base path:
```bash
VITE_BASE_PATH=/ZenJournal-AI/ npm run build
npm run preview
```

## Troubleshooting

If still seeing a blank screen:

1. **Check browser console** (F12 → Console tab):
   - Look for 404 errors on assets
   - Check for JavaScript errors

2. **Verify GitHub Pages settings**:
   - Repository Settings → Pages
   - Source should be "GitHub Actions"
   - Branch should be "main"

3. **Clear cache**:
   - Hard refresh: Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)
   - Or open in incognito/private window

4. **Check Actions logs**:
   - Actions tab → Latest workflow run
   - Look for build errors

## What Changed

### Before:
- Build output used absolute paths (assuming root deployment)
- Service worker cached absolute paths
- Assets couldn't be found at `/ZenJournal-AI/` subdirectory

### After:
- Build output uses correct base path `/ZenJournal-AI/`
- Service worker dynamically adapts to deployment location
- All assets load correctly from subdirectory

## Additional Notes

- The `VITE_BASE_PATH` environment variable is only set during GitHub Actions build
- Local development still uses `/` as base path
- Service worker is smart enough to handle both scenarios
- No code changes needed in React components - Vite handles all path transformations

## Success Indicators

When working correctly, you should see:
- ✅ App loads at https://[username].github.io/ZenJournal-AI/
- ✅ No 404 errors in console
- ✅ Service worker registers successfully
- ✅ All CSS, JS, and images load properly
- ✅ App is fully functional

## Repository Structure
```
ZenJournal-AI/
├── .github/
│   └── workflows/
│       └── deploy.yml          ← Fixed workflow
├── public/
│   ├── manifest.json
│   └── sw.js                   ← Fixed service worker
├── src/
│   ├── App.tsx
│   ├── main.tsx
│   └── ...
├── index.html                  ← Fixed HTML
├── vite.config.ts              ← Fixed config
├── package.json
└── README.md
```
