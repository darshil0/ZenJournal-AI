# Codebase Audit Log

Last updated: **December 29, 2026** (Release `1.1.6` + `[Unreleased]` updates)

## Summary

- **Codebase fixes verified:** TypeScript check (`tsc --noEmit`), production Vite build (`vite build`), **20/20** Vitest unit tests, and `npm audit --omit=dev --audit-level=high` (**0 high, 0 critical**) all pass with zero `GEMINI_API_KEY` references in `dist/`.
- **ZJ-15 resolved (non-breaking):** Safe `npm audit fix` removed all 13 high and 4 critical findings (down from 30 total findings to 1 low + 2 moderate transitive build/typography findings that only clear with breaking downgrades). `server.ts` now supports `HOST` (`process.env.HOST || '0.0.0.0'`) so self-hosters can bind to `127.0.0.1` while keeping preview container compatibility.

## Issues Found & Fixed in This Audit Pass

| Area | File(s) | Issue | Fix |
|------|---------|-------|-----|
| Import Security | `src/utils/importers.ts` | Imported JSON HTML `content` was not sanitized before entering Tiptap | Added `sanitizeImportedHtml` stripping `<script>`, `<style>`, `<iframe>`, `<object>`, `<embed>`, `<form>`, `<svg>`, `<math>`, inline `on*` handlers, and unsafe `href`/`src` URLs |
| Dead Code / Duplication | `src/utils/importers.ts` | Unreachable Day One fallback branch inside `if (!maybeEntries)`; duplicated `escapeHtml` and `isSafeLink` | Removed dead branch and reused `escapeHtml` / `isSafeUrl` from `journal.ts` |
| Timezone Accuracy | `src/utils/importers.ts`, `src/services/ai.ts`, `src/components/AnalyticsModal.tsx` | `Date.parse` / `new Date(journaledAt)` parsed `YYYY-MM-DD` as UTC midnight, shifting dates in negative UTC offsets | Switched to `parseLocalDateInput`, `parseJournalDate`, and `toLocalDateKey` |
| Duplicated Helpers | `src/components/AnalyticsModal.tsx`, `src/components/HabitsView.tsx`, `src/utils/sentiment.ts` | Duplicate `plainWords` / `toLocalDateStr` helpers, unused `moodScoreByDay` map, and naive entity stripping | Reused `countWords`, `toLocalDateKey`, and `stripHtmlAndDecode` from `journal.ts` and removed dead map |
| ID Generation & Dark Mode | `src/utils/helpers.tsx` | `generateId` fallback used `Math.random()`; `HighlightText` lacked dark-mode highlight colors | Upgraded fallback to `crypto.getRandomValues` and added `dark:` classes on `<mark>` |
| Native Browser Dialogs | `src/App.tsx` | `deleteEntry`, `handleClearChat`, `addImage`, and `setLink` relied on `window.confirm` / `window.prompt` | Replaced with accessible, Escape-closeable in-app confirmation and URL input dialogs |
| Unhandled Promise | `src/App.tsx` | `navigator.clipboard.writeText` lacked availability check and `.catch()` handler | Added feature check and `.then/.catch` with toast feedback |
| Audio & Effect Hygiene | `src/components/MeditationTimerModal.tsx` | `AudioContext` was never closed after chime playback; session completion side effects ran inside state updater | Closed `AudioContext` in `osc.onended` and moved completion side effects into a dedicated `useEffect` |
| Weekly Trend Icon | `src/components/Insights.tsx` | Trend card always rendered `<ArrowUpRight />` regardless of trend direction | Mapped `Improving`, `Declining`, `Stable`, and `Starting` to distinct icons and tones |
| Accessibility & Selectors | `src/components/Header.tsx`, `src/App.tsx`, `src/components/HabitsView.tsx`, `src/components/PromptLibraryModal.tsx`, `src/components/Insights.tsx`, `src/components/MeditationTimerModal.tsx` | Fragile `input[placeholder=...]` focus selectors and missing `aria-label`, `aria-pressed`, `aria-expanded`, and `type="button"` attributes | Switched selectors to `input[aria-label="Search reflections"]` and added missing ARIA and button attributes |
| Editor Font Size | `src/index.css`, `src/components/EditorSection.tsx`, `src/App.tsx` | Unlayered `.ProseMirror` `text-[17px]` overrode Tailwind utilities in v4 | Switched to `--zj-editor-font-size` driven by `data-editor-size` (`14px` / `17px` / `20px`) with `em`-scaled headings/code |
| Voice Dictation | `src/components/VoiceDictationButton.tsx`, `src/components/EditorSection.tsx` | Cross-entry bleed risk, HTML-unsafe insertion, naive spacing, and lumped error messages | Added `resetKey`, safe `{ type: 'text' }` insertion, cursor-aware spacing, `abort()` cleanup, live `aria-live` banner, and granular error messages |
| Vite 6 HMR Rejection | `server.ts` | `createViteServer` in middleware mode still triggered `transport.connect(...)` WebSocket rejections | Passed `hmr: false, ws: false` and patched `/@vite/client` in dev mode while preserving all Vite exports |
| CI Runtime Mismatch | `.github/workflows/deploy.yml` | CI pinned Node 20 while Vitest 5 requires `>=22.12.0` | Upgraded workflow to `node-version: 22` |
| Vault Validation | `src/utils/crypto.ts` | No upper bound on PBKDF2 iterations and `base64ToBytes` sat outside `try/catch` | Capped iterations at `2,000,000` and moved `base64ToBytes` inside `try/catch` |

## Earlier Resolved Release Highlights (Summary)

- Migrated Gemini calls to server-side Express 5 proxy (`server.ts`, `gemini-helium`, `store: false`) with explicit opt-in consent (`aiConsentGranted`).
- Fixed editor history isolation per entry, flush-on-switch/exit auto-save, corrupt JSON backups, forced version-restore snapshots, and storage quota warnings.
- Upgraded service worker to `zenjournal-v2` (network-first HTML, cache purge on activate, `/api/` bypass).
- Added code splitting via function-based `manualChunks` and `React.lazy` for 5 secondary views/modals (main `index` bundle trimmed from `980K` to `258K`).
- Removed unused packages (`@tiptap/extension-link`, `@tiptap/extension-underline`, `autoprefixer`).
- Added client-side image compression on editor drop (`>350 KB` resized to max `1200 px` JPEG `0.78`, `1.5 MB` post-compression cap).
- Fixed modal/drawer z-index layering and rendered Key Themes chips inside entry insights.
