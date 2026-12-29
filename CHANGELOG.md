# Changelog

All notable changes to ZenJournal AI will be documented in this file.

## [Unreleased] - 2026-12-29

### Added
- **Server-Side Gemini AI Proxy (`server.ts`, `src/services/ai.ts`, `metadata.json`):** Added an Express 5 backend serving `GET /api/ai/status`, `POST /api/ai/insight`, `POST /api/ai/prompt`, `POST /api/ai/chat`, and `POST /api/ai/weekly-summary` via `@google/genai` (`^2.4.0`, `gemini-helium`, `store: false`) with input validation and payload size limits. Browser builds no longer import `@google/genai` or bundle `GEMINI_API_KEY`.
- **Explicit AI Opt-In Consent (`src/types.ts`, `src/App.tsx`, `src/components/SettingsModal.tsx`, `src/components/ChatOverlay.tsx`):** Added `aiConsentGranted` (default off) with a consent modal, Companion opt-in card, and Settings → AI Privacy & Consent toggle. Daily prompts are requested on demand rather than automatically on page load.
- **2027 Vision Board (`src/components/VisionBoardView.tsx`, `src/data/visionDefaults.ts`, `src/assets/images/`):** Added a dedicated vision board workspace with a starter board, 4 bundled images, milestones, drag/reorder, lightbox viewer, JSON export, and **Reflect in Journal** on both full boards and individual cards.
- **Habit Tracking (`src/components/HabitsView.tsx`):** Added a 7-day interactive completion grid, live streak counters, a 28-day completion strip, and one-click logging to the journal.
- **Vault Encryption, Weekly Backup Reminder & Importers (`src/utils/crypto.ts`, `src/utils/importers.ts`, `src/components/VaultLockScreen.tsx`, `src/components/EncryptedExportModal.tsx`):** Added optional AES-GCM-256 local storage encryption (`PBKDF2-SHA256`, 210,000 iterations), `.zenlock.json` backup export, a Settings toggle and subtle banner for weekly backup reminders, and imports for ZenJournal JSON, Day One JSON, Markdown (`.md`), and encrypted vaults.
- **Reflection Tools & On-Device Analytics (`src/components/PromptLibraryModal.tsx`, `src/components/MeditationTimerModal.tsx`, `src/components/AnalyticsModal.tsx`, `src/components/VoiceDictationButton.tsx`):** Added 32 curated prompts across 8 themes with favorites, a guided breathing timer with Web Audio API chimes, local sentiment/moving-average/heatmap/cadence analytics, and Web Speech API dictation.
- **Custom Themes & Font Pairings (`src/data/themes.ts`, `src/index.css`):** Added 6 accent palettes, 4 font pairings, live OS `prefers-color-scheme` tracking, and working editor font-size presets (`small`, `medium`, `large`).
- **Auto-Save Toggle (`src/components/SettingsModal.tsx`):** Added an **Auto-Save Edits** switch wired to `settings.autosave`.
- **Key Themes Display (`src/components/Insights.tsx`):** Rendered `key_themes` chips inside the entry insights panel.
- **Client-Side Image Compression (`src/components/EditorSection.tsx`):** Automatically resizes and compresses dropped images larger than 350 KB (max 1200 px, JPEG quality `0.78`) before applying the 1.5 MB inline storage check.
- **Persistent AI Companion (`src/components/ChatOverlay.tsx`):** Added `localStorage`/vault persistence for `zenjournal_chat_messages`, an open-entry context toggle, preserved line breaks, auto-scroll, inline error messages, clear chat, and one-click conversion of chat threads into journal entries.
- **Automated Tests (`tests/journal.test.ts`, `src/utils/journal.ts`):** Added 14 Vitest unit tests covering local date parsing, streaks, date-range filtering, search matching, HTML entity decoding, corrupt-data backups, forced history snapshots, and chat/vision conversions.

### Changed
- **Code Splitting & Lazy Loading (`vite.config.ts`, `src/App.tsx`):** Converted `manualChunks` to a function splitting `editor`, `motion`, `ui-utils`, and `react-vendor`, and lazy-loaded `VisionBoardView`, `HabitsView`, `MeditationTimerModal`, `PromptLibraryModal`, and `AnalyticsModal` behind `React.Suspense`. Main `index` bundle dropped from 980K to 258K.
- **Service Worker v2 (`public/sw.js`):** Upgraded cache to `zenjournal-v2`, purging old caches on `activate`, bypassing `/api/` and cross-origin requests, using network-first for HTML navigations, and stale-while-revalidate for static assets.
- **CI Workflow (`.github/workflows/deploy.yml`):** Upgraded from `node-version: 20` to `node-version: 22` (matching Vitest 5's `>=22.12.0` requirement), added `npm run lint` and `npm test` checks before building `./dist` with `VITE_BASE_PATH=/ZenJournal-AI/`, and removed the client-side `GEMINI_API_KEY` build env var.
- **Documentation & Badges (`README.md`, `DEPLOYMENT_FIX.MD`):** Updated repository links (`CHANGELOG.md`, `DEPLOYMENT_FIX.MD`, `.github/workflows/deploy.yml`, `LICENSE`, `react.dev`, `www.linkedin.com`, labeled `feature-request` issue URLs), fixed the `version-1.1.6` badge color to hex `059669`, expanded stack badges and acknowledgments, synced installed dependency versions and the root file tree, and aligned Node.js (`22.12+`) and lockfile notes.
- **Dependency Cleanup (`package.json`):** Removed unused `@tiptap/extension-link`, `@tiptap/extension-underline`, and `autoprefixer` packages.
- **Dependency Updates & Configurable Bind Host (`package-lock.json`, `server.ts`, `README.md`, `docs/`):** Upgraded non-breaking transitive dependencies via `npm audit fix` (no `--force`), clearing all 13 high and 4 critical audit findings (leaving only 1 low Windows-only `esbuild` dev advisory and 2 moderate `postcss-selector-parser` advisories via `@tailwindcss/typography`). Updated `server.ts` to read `process.env.HOST || '0.0.0.0'` so self-hosters can bind to `127.0.0.1` while preserving container reachability.
- **Weekly Summary Schema (`server.ts`, `src/components/Insights.tsx`):** Computed exact `moodDistribution`, `topMood`, and `sessionCount` deterministically on the server and added inline `summaryError` display and safe division guards.

### Fixed
- **Organized Documentation (`docs/`):** Added structured guides in `docs/README.md`, `docs/ARCHITECTURE.md`, `docs/FEATURES.md`, `docs/PRIVACY_AND_SECURITY.md`, `docs/DEPLOYMENT.md`, and `docs/CODE_AUDIT.md`, cross-linked from `README.md`.
- **Import Sanitization & Security Tests (`tests/security-and-import.test.ts`):** Added 6 Vitest unit tests covering imported HTML sanitization, local frontmatter date parsing, vault PBKDF2 iteration bounds, and entity-decoded sentiment scoring (20 total unit tests).
- **Editor Font Size Setting (`src/index.css`, `src/components/EditorSection.tsx`, `src/App.tsx`):** Replaced the unlayered `.ProseMirror` `text-[17px]` rule with a `--zj-editor-font-size` variable driven by `data-editor-size` on both the document root and editor wrapper so **Small** (`14px`), **Medium** (`17px`), and **Large** (`20px`) update editor text immediately, with headings and code scaling proportionally (`em` units).
- **Vite Middleware HMR WebSocket (`server.ts`):** Passed `hmr: false, ws: false` to `createViteServer` in Express middleware mode and patched `/@vite/client` in dev mode to skip `transport.connect(...)`, eliminating unhandled `WebSocket closed without opened` rejections in proxy environments.
- **Vault Decryption Validation (`src/utils/crypto.ts`):** Capped accepted PBKDF2 iterations at `2,000,000` in `isEncryptedVaultPayload` and moved `base64ToBytes` inside the `try/catch` in `decryptVaultBackup` so malformed vault files return a clean error message.
- **Import Sanitization & Cleanup (`src/utils/importers.ts`):** Added `sanitizeImportedHtml` to strip dangerous tags, inline `on*` handlers, and unsafe `href`/`src` URLs on imported JSON entries; removed an unreachable Day One branch; reused `escapeHtml`, `isSafeUrl`, and `parseLocalDateInput` from `journal.ts`.
- **In-App Dialogs & Clipboard Safety (`src/App.tsx`):** Replaced native `window.confirm` and `window.prompt` calls (`deleteEntry`, `handleClearChat`, `addImage`, `setLink`) with accessible, Escape-closeable React dialogs and handled `navigator.clipboard.writeText` errors gracefully.
- **Voice Dictation Hardening (`src/components/VoiceDictationButton.tsx`, `src/components/EditorSection.tsx`):** Added `resetKey` entry-switch stopping, `abort()` cleanup, ref-stabilized callbacks, plain-text cursor-aware spacing, `aria-live` listening banner, `aria-pressed` indicator, and granular microphone error messages.
- **Timezone Consistency & Deduplication (`src/services/ai.ts`, `src/components/AnalyticsModal.tsx`, `src/components/HabitsView.tsx`, `src/utils/sentiment.ts`):** Reused `parseJournalDate`, `toLocalDateKey`, `countWords`, and `stripHtmlAndDecode` across analytics, habits, sentiment, and weekly summary filtering; removed dead `moodScoreByDay` code.
- **ID Fallback & Dark-Mode Search Highlights (`src/utils/helpers.tsx`):** Upgraded `generateId` fallback to `crypto.getRandomValues` and added dark-mode classes to `HighlightText` `<mark>` tags.
- **Audio, Effect & UI Polish (`src/components/MeditationTimerModal.tsx`, `src/components/Insights.tsx`, `src/components/Header.tsx`, `src/components/PromptLibraryModal.tsx`):** Closed `AudioContext` on chime end, moved timer completion side effects out of state updater, rendered direction-accurate weekly trend icons, switched mobile search focus selectors to `aria-label`, and added missing `type="button"`, `aria-label`, `aria-pressed`, and `aria-expanded` attributes.
- **Data Safety & Persistence (`src/App.tsx`, `src/utils/journal.ts`):** Isolated Tiptap editor undo/redo history per `selectedId`, flushed pending saves on entry switch/`beforeunload`/`visibilitychange`/export/vault lock, preserved unreadable `localStorage` JSON under `*_corrupt_backup_<timestamp>`, always snapshotted current text before restoring a version, surfaced quota warnings, and synced across tabs via the `storage` event.
- **Local Timezone Dates & Streaks (`src/utils/journal.ts`, `src/components/Sidebar.tsx`, `src/components/Header.tsx`):** Parsed `YYYY-MM-DD` date inputs and journal dates in local time so streaks and date filters match the selected calendar day across time zones.
- **Editor State & Extensions (`src/components/EditorSection.tsx`, `src/App.tsx`):** Subscribed to Tiptap `transaction` and `selectionUpdate` events for fresh toolbar active/disabled states and removed duplicate `Underline`/`Link` extension registrations.
- **Search Precision & Word Counting (`src/utils/journal.ts`, `src/components/Header.tsx`):** Decoded HTML entities for search/previews, prevented scattered-letter false matches, and switched empty-entry checks to accurate word counting.
- **Layering, Accessibility & Safe Rendering (`src/components/`, `index.html`):** Standardized modal/drawer z-index layering so overlays sit cleanly above the sidebar (`z-40`/`z-50`), added `aria-label`, `aria-pressed`, and `role="dialog"` attributes across Settings selects, sidebar search, toolbar buttons, tag removal, and modals, validated link/image URLs with `isSafeUrl`, escaped HTML when generating entries, and replaced unsafe startup handling in `index.html` with a safe DOM fallback gated by `data-mounted="true"`.
- **Keyboard Shortcuts (`src/App.tsx`):** Replaced `Ctrl+N`/`Ctrl+F` browser overrides with safe `Ctrl/Cmd + K` search focusing alongside `Ctrl/Cmd + S` and `Escape`.

## [1.1.6] - 2026-09-13

### Fixed
- **Serif Utility Class Correction (`src/App.tsx`, `src/components/SettingsModal.tsx`, `src/components/ChatOverlay.tsx`, `src/components/Insights.tsx`):** Replaced four occurrences of the incorrect Tailwind class `serif` with `font-serif` to ensure proper font family rendering.
- **Sidebar Loader Icon (`src/components/Sidebar.tsx`):** Corrected `Loader2` import from `lucide-react` and removed redundant inline SVG component definition.
- **Overlay Exit Animations (`src/App.tsx`, `src/components/ChatOverlay.tsx`, `src/components/Insights.tsx`, `src/components/SettingsModal.tsx`):** Wrapped conditionally rendered overlays (`ChatOverlay`, `WeeklySummaryOverlay`, `SettingsModal`) with `AnimatePresence` in `App.tsx` and removed internal early null returns so Framer Motion exit animations execute on unmount.
- **Comprehensive Dark Mode (`src/components/`):** Added complete dark-mode Tailwind classes (`dark:`) covering backgrounds, text, borders, inputs, buttons, and card containers across `ChatOverlay`, `WeeklySummaryOverlay`, `SettingsModal`, `EditorSection`, `Header`, `Sidebar`, and the `App.tsx` footer.
- **XSS Prevention in Reflection Answers (`src/App.tsx`):** Escaped untrusted AI reflection prompt text in `handleAnswerReflection` before constructing editor HTML content to prevent HTML/script injection.
- **HighlightText Regex Reliability (`src/utils/helpers.tsx`):** Fixed regex statefulness in `HighlightText` by separating string splitting from non-global pattern matching, guaranteeing deterministic highlights across re-renders and term lists.
- **Cleaned Unused Imports (`src/components/ChatOverlay.tsx`, `src/components/SettingsModal.tsx`):** Removed unused `AnimatePresence` imports.

## [1.1.5] - 2026-05-12

### Added
- **Sub-path Hosting Robustness (`index.html`):** Added a `<base href="./">` tag to ensure more reliable relative path resolution for Service Worker registration and other assets when deployed in subdirectories.

### Fixed
- **CI/CD Build Reliability (`.github/workflows/deploy.yml`):** Added `GEMINI_API_KEY` to the build environment to align with application requirements and ensure successful deployment initialization.
- **Redundant Logic Refactoring (`src/App.tsx`, `src/components/EditorSection.tsx`):** Consolidated history snapshotting into a reusable `createHistorySnapshot` helper and implemented a centralized `handleRestoreVersion` callback. This eliminates duplicated code across auto-save, manual save, and version restoration.
- **Dependency Cleanup (`package.json`):** Removed unused `express` and `@types/express` dependencies, reducing the overall package size and complexity.
- **Version Alignment:** Updated `package.json` to version 1.1.5 to stay synchronized with the changelog.

## [1.1.4] - 2026-04-18

### Fixed
- **GitHub Pages Deployment (`.github/workflows/deploy.yml`, `vite.config.ts`):** Resolved blank screen issue on GitHub Pages by adding `VITE_BASE_PATH` environment variable to the build workflow. The application now correctly builds for subdirectory deployment at `/ZenJournal-AI/` instead of assuming root path.
- **Service Worker Path Handling (`public/sw.js`):** Updated service worker to dynamically detect the base path from its location, ensuring asset caching works correctly in both local development (root path) and production deployment (subdirectory path).
- **Asset Loading (`index.html`):** Fixed service worker registration to use relative paths and properly detect the base path, preventing 404 errors on deployed assets.
- **Build Configuration (`vite.config.ts`):** Enhanced Vite config to properly read and apply `VITE_BASE_PATH` from environment variables, with console logging for build verification and fallback to root path for local development.

## [1.1.3] - 2026-04-18

### Fixed
- **Auto-save Reliability (`src/App.tsx`):** Resolved race conditions where content could be saved to the wrong entry during rapid switching. Auto-save now captures the target entry ID at the start of the debounce period and clears pending timeouts when selecting a new entry.
- **Data Integrity (`src/App.tsx`):** Implemented a centralized `generateId` helper to ensure consistent and collision-resistant unique identifiers for entries and messages, with a fallback for environments where `crypto.randomUUID` is unavailable.
- **AI Token Optimization (`src/services/ai.ts`):** Added a `stripHtml` utility to clean journal content before sending it to the Gemini API. All AI requests now use truncated plain-text, significantly reducing token consumption and improving analysis accuracy.
- **Insight Accuracy (`src/App.tsx`):** Updated the empty-content check in `handleGenerateInsight` to use Tiptap's plain-text output, preventing requests for entries containing only empty HTML tags.
- **UI/UX Consistency (`src/App.tsx`):** Enhanced the Weekly Summary overlay with mood emojis for better visual glanceability. Corrected the "Last Saved" timestamp to accurately reflect persistence events.
- **PWA Capabilities (`index.html`):** Restored Service Worker registration and removed conflicting inline body styles that interfered with theme transitions.

## [1.1.2] - 2026-04-17
 
### Fixed
- **CI/CD Pipeline (`.github/workflows/deploy.yml`):** Added `VITE_BASE_PATH` and `GEMINI_API_KEY` to the build process. Correctly configured the workflow to handle sub-path deployments on GitHub Pages, enabled `cancel-in-progress`, and added `fetch-depth: 0` to the checkout step for improved metadata retrieval and build resilience.
- **Sub-path Hosting Compatibility (`index.html`, `public/sw.js`):** Converted absolute paths for `manifest.json`, `sw.js`, and the main script bundle to relative paths. This ensures the application loads correctly and the Service Worker caches the right assets when hosted in a sub-folder (like a GitHub repository page).

## [1.1.1] - 2026-04-17

### Fixed
- **AI Model Name (`src/services/ai.ts`):** Corrected invalid Gemini model identifier `"gemini-3-flash-preview"` to `"gemini-2.0-flash"` across all AI service calls (`generateJournalInsight`, `chatWithAI`, `generateWeeklySummary`, `generatePersonalizedPrompt`). The previous string caused all AI features to fail at runtime.
- **Duplicate Toolbar Buttons (`src/App.tsx`):** Removed redundant Bold, Italic, and Bullet List buttons that were rendered twice in the editor toolbar. The duplication caused visual clutter and confusing active-state behavior.
- **Stale Closures in Keyboard Shortcuts (`src/App.tsx`):** Refactored `createNewEntry`, `updateEntry`, `deleteEntry`, and `handleSave` into `useCallback` hooks. The `useEffect` registering keyboard shortcuts (`Ctrl+N`, `Ctrl+S`, `Escape`) now correctly lists these stable callbacks in its dependency array, preventing stale closure bugs where actions could silently operate on outdated state.
- **`handleSave` State Mutation (`src/App.tsx`):** Rewrote `handleSave` to use a functional state update pattern (`setEntries` with updater function) rather than closing over the `selectedEntry` memo value, ensuring it always saves against the current entry regardless of render timing.
- **History Dropdown Click-Outside (`src/App.tsx`):** Added a `useRef` + `mousedown` event listener to close the Version History dropdown when clicking outside of it. Previously, the dropdown could only be closed via the Escape key or by selecting a version.
- **`window.innerWidth` in Animation Props (`src/App.tsx`):** Replaced inline `window.innerWidth < 1024` calls inside `motion` component `initial`/`animate`/`exit` props with a reactive `isMobile` state variable backed by a `resize` event listener. The previous approach evaluated viewport width only once at initial render, causing incorrect sidebar slide-in direction after window resize.
- **Footer "Last Saved" Timestamp (`src/App.tsx`):** Changed footer timestamp source from `new Date()` (always showing current clock time) to `new Date(selectedEntry.updatedAt)` so it correctly reflects when the entry was last persisted.
- **AI Payload Bloat (`src/services/ai.ts`):** Stripped `history` arrays, raw `insight` JSON blobs, and full HTML content from entries before sending to `generatePersonalizedPrompt` and `generateWeeklySummary`. Entry content is now plain-text and capped at 500 characters per entry, significantly reducing token usage and preventing context-window errors on large journals.
- **Missing ProseMirror Styles (`src/index.css`):** Added CSS rules for heading levels (h1–h3), ordered lists, blockquotes, inline code, code blocks, links, images, horizontal rules, and task-list checkboxes. Previously, Tiptap extensions like `TaskList`, `Link`, and `Image` rendered without any styling.

## [1.1.0] - 2026-04-09

### Added
- **Advanced Search:** Support for complex queries including exact phrase matching (`"phrase"`), word exclusion (`-word`), tag inclusion (`#tag`), and tag exclusion (`-#tag`).
- **Tagging Enhancements:** Multi-tag filtering (AND logic), clickable tags in the entry list, and a "Clear all" button in the editor.
- **Entry Editing:** Full support for loading and updating existing entries directly from the sidebar.
- **Search Tips:** Added an info icon in the search bar that displays helpful search shortcuts on hover.
- **Focus Mode:** Introduced a distraction-free writing environment that hides sidebars and AI insights.
- **Jump to Date:** Added a calendar-based navigation tool to quickly find entries by date.
- **Image Drag & Drop:** Support for dragging images directly into the editor.
- **Settings Modal:** New interface for personalizing font size, theme, and managing data exports.
- **Export Functionality:** Ability to download the entire journal as a JSON file.
- **Metadata Fields:** Added `createdAt`, `updatedAt`, and `journaledAt` to all journal entries.
- **Formatting Tools:** Expanded editor toolbar with Underline, Task Lists, Links, and Image support.
- **Seed Data:** Added a "Seed 20 Entries" feature to help new users explore the app.

### Changed
- **Editor Sync:** Refined editor-to-entry synchronization using React refs to ensure reliable saving when switching entries.
- **Performance:** Implemented debounced saving to reduce lag in long entries.
- **UI/UX:** Refined sidebar layout with better filtering options (Last 7 Days, This Month).
- **AI Integration:** Enhanced AI insights with "Answer Reflection" functionality to directly respond to prompts.
- **Streak Logic:** Improved streak calculation to handle timezones and missing days more accurately.

### Fixed
- **Cursor Jump:** Resolved the issue where the cursor would jump to the end of the editor during updates.
- **Search Reliability:** Fixed search filtering to correctly match titles and content.
- **Responsive Design:** Improved sidebar behavior on smaller screens.

## [1.0.0] - 2026-03-13

### Added
- Initial release of ZenJournal AI.
- Basic rich text editing with Tiptap.
- AI-generated insights and mood tracking.
- Local storage persistence.
- Weekly summary generation.
- Basic tag and search system.
