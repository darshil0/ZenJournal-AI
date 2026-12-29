# ZenJournal AI

> A minimalist, local-first journaling workspace with a 2027 Vision Board, habit tracking, AES-GCM-256 vault encryption, local mood analytics, and opt-in server-side Gemini AI features.

[![Deploy to GitHub Pages](https://github.com/darshil0/ZenJournal-AI/actions/workflows/deploy.yml/badge.svg)](https://github.com/darshil0/ZenJournal-AI/actions/workflows/deploy.yml)
[![Version](https://img.shields.io/badge/version-1.1.6-059669.svg)](CHANGELOG.md)
[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE)
[![React](https://img.shields.io/badge/React-19.2-blue.svg)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue.svg)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6.4-646CFF.svg)](https://vite.dev/)
[![Express](https://img.shields.io/badge/Express-5.3-000000.svg)](https://expressjs.com/)
[![Vitest](https://img.shields.io/badge/Vitest-5.1-6E9F18.svg)](https://vitest.dev/)

[Live Demo](https://darshil0.github.io/ZenJournal-AI/) | [Docs](docs/README.md) | [Changelog](CHANGELOG.md) | [Deployment Guide](docs/DEPLOYMENT.md) | [Report Bug](https://github.com/darshil0/ZenJournal-AI/issues) | [Request Feature](https://github.com/darshil0/ZenJournal-AI/issues/new?labels=feature-request)

---

## 🌿 Vision

ZenJournal AI is designed to be a calm, distraction-free sanctuary for daily reflection. Your journal entries, vision boards, habits, meditation stats, favorite prompts, and companion chat history are stored locally in your browser with optional AES-GCM-256 vault encryption. When you explicitly opt in, AI insights, prompts, summaries, and chat run through our server-side Express proxy (`server.ts`) using Google Gemini (`gemini-helium`) with `store: false`.

---

## ✨ Features

### 📝 Core Journaling
- **Rich Text Editor:** Built with Tiptap 3 (`StarterKit` with bold, italic, underline, lists, task lists, links, and images), live toolbar active/disabled states, and per-entry isolated undo/redo history.
- **Voice Dictation:** Browser-based speech-to-text entry dictation via the Web Speech API.
- **Mood Tracking:** 9 preset moods (`Joyful`, `Calm`, `Anxious`, `Sad`, `Angry`, `Confused`, `Numb`, `Grateful`, `Overwhelmed`).
- **Smart Tagging:** Custom tags with multi-tag AND filtering and accessible remove controls.
- **Reliable Auto-Save & History:** Debounced saves (800 ms) that respect your `autosave` setting and flush automatically when switching entries, hiding the tab, or unloading. Up to 10 snapshots per entry; restoring a version always saves your current text first.
- **Advanced Search:** Supports exact phrases (`"phrase"`), exclusions (`-word`), tag inclusion (`#tag`), tag exclusion (`-#tag`), decoded HTML entities (such as `&`), and bounded typo tolerance without scattered-letter false matches.
- **Local Dates & Streak:** Local-timezone calendar parsing (`YYYY-MM-DD`) so streaks and date filters stay accurate in every time zone.
- **Seed Data:** 20 sample journal entries available to explore features immediately.

### 🖼️ 2027 Vision Board
- **Dedicated Workspace:** Plan and visualize goals for 2027 with a starter board and 4 bundled images.
- **Interactive Cards:** Add, edit, drag/reorder, track goal milestones, inspect images in a lightbox, export board JSON, and launch **Reflect in Journal** on either the entire board or any individual card.

### ✅ Habit Tracking
- **Daily Grid & Streaks:** 7-day interactive completion grid, live streak counters, a 28-day completion strip, and one-click logging to your journal.

### 🧘 Reflection & Local Analytics
- **Prompt Library:** 32 curated prompts across 8 themes (`Gratitude`, `Clarity`, `Growth`, `Stress Relief`, `Relationships`, `Creativity`, `Evening`, `2027 Vision`) with favorites.
- **Meditation Timer:** Guided breathing patterns with synthesized Web Audio API chimes and a post-session journal shortcut.
- **On-Device Analytics:** Local sentiment scoring, 7-day moving average chart, 28-day activity heatmap, and weekday writing cadence calculated entirely in the browser.

### 🤖 Opt-In AI Features (Server-Side Proxy)
All AI features are **off until you opt in** (in the consent prompt, Companion drawer, or Settings → AI Privacy & Consent) and call `/api/ai/*` on `server.ts` using `gemini-helium` with `store: false`:
- **Entry Analysis:** Mood score (1–10), mood label, **Key Themes** chips, summary, insight of the day, reflection paragraph, and follow-up prompt with accurate word counting.
- **Weekly Summaries:** Deterministic mood distribution, session count, and top mood computed on the server, paired with AI-generated average mood, trend, and recurring themes for the past 7 days.
- **AI Companion:** Persistent local chat history, optional open-entry context toggle, preserved line breaks, auto-scroll, clear inline error messages, selectable tones (`warm`, `clinical`, `poetic`, `direct`), and one-click conversion into a journal entry.
- **Daily Prompt:** On-demand personalized prompt generated from up to 5 recent entries (never requested automatically on page load).

### 🔒 Privacy, Security & Backups
- **Local-First Persistence:** Stored in browser `localStorage` with cross-tab sync, quota warnings, and automatic client-side image compression (resizes dropped images over 350 KB to max 1200 px JPEG at quality `0.78`, enforcing a 1.5 MB limit after compression).
- **Corrupt Data Recovery:** Unreadable stored JSON for entries or vision boards is preserved under a timestamped `*_corrupt_backup_*` key instead of being silently overwritten.
- **Vault Lock (AES-GCM-256):** Optional passphrase-protected local storage encryption using Web Crypto API (`PBKDF2-SHA256`, 210,000 iterations), covering entries, vision boards, habits, meditation stats, favorite prompts, and chat history.
- **Encrypted Backups & Weekly Reminder:** Export `.zenlock.json` encrypted vault backups and toggle a weekly reminder banner in Settings.
- **Multi-Format Import & Export:** Export plain JSON or `.zenlock.json`, and import from **ZenJournal JSON**, **Day One JSON**, **Markdown (`.md`)**, or **Encrypted Vault (`.zenlock.json`)** in Settings → Import Journal.
- **Safe Links & Rendering:** Validates link and image URLs to allow `http(s)` / `mailto` (plus safe `data:image/*` for images) and escapes HTML when generating entries from chats, prompts, or vision cards.
- **Server-Only API Key:** `GEMINI_API_KEY` stays strictly in server-side `process.env` and is never included in the browser bundle.

### 🎯 Customization & UX
- **Appearance:** Light, Dark, and live-tracking System theme modes.
- **6 Accent Palettes:** Sage, Ocean, Lavender, Terracotta, Amber, and Ink.
- **4 Font Pairings:** Modern Sans (Inter), Editorial Serif (Cormorant Garamond), Classic Literary (Lora), and Studio Mono (JetBrains Mono), loaded from Google Fonts.
- **Editor Preferences:** Working Small, Medium, and Large font-size presets and an **Auto-Save Edits** toggle in Settings.
- **Accessibility & Responsive Layout:** Focus Mode, mobile drawer navigation that auto-closes on selection, dialog/modal layering above the sidebar, and `aria-label` / `aria-pressed` / `role="dialog"` support across controls.
- **PWA Service Worker:** `public/sw.js` (`zenjournal-v2`) cleans up old caches, skips `/api/*`, uses network-first for HTML navigations, and stale-while-revalidate for static assets.

---

## 🚀 Getting Started

### Prerequisites
- **Node.js:** `22.12+` (required by Vitest 5, CI, and full-stack `npm start` running `node server.ts`) ([Download](https://nodejs.org/))
- **npm:** Included with Node.js (CI runs `npm ci` with `package-lock.json`; `bun.lock` is also present)
- **Google Gemini API Key (optional):** Needed only if you want live AI features via `server.ts`. Get one at [Google AI Studio](https://aistudio.google.com/app/apikey).

### Local Development Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/darshil0/ZenJournal-AI.git
   cd ZenJournal-AI
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Optional: configure environment variables**

   Create a `.env` file in the project root (server-side only):
   ```env
   GEMINI_API_KEY=your_actual_api_key_here
   ```

4. **Start the full-stack dev server**
   ```bash
   npm run dev
   ```
   This runs `tsx server.ts`, mounting Vite in middleware mode alongside the `/api/ai/*` routes at `http://localhost:3000`.

5. **Run checks & build**
   ```bash
   npm run lint   # TypeScript type check (tsc --noEmit)
   npm test       # Vitest unit tests (20 tests)
   npm run build  # Production frontend bundle in dist/
   npm start      # Run production server (node server.ts)
   ```

### Available npm Scripts

| Script | Command | Description |
|--------|---------|-------------|
| `npm run dev` | `tsx server.ts` | Start Express + Vite dev server on port 3000 |
| `npm start` | `node server.ts` | Start production Express server serving `dist/` and `/api/ai/*` |
| `npm run build` | `vite build` | Build production frontend into `dist/` with lazy loading and function-based chunk splitting |
| `npm run preview` | `vite preview` | Preview built static `dist/` assets without API proxy |
| `npm run lint` | `tsc --noEmit` | Run TypeScript type checking |
| `npm test` | `vitest run` | Run unit tests in `tests/` (20 tests) |
| `npm run clean` | `rm -rf dist` | Remove the `dist/` build directory |

### Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `GEMINI_API_KEY` | Server-only Gemini API key read by `server.ts` (never bundled into client JS) | No | Unset |
| `APP_URL` | Hosted URL for the app (injected automatically in hosted environments) | No | Unset |
| `PORT` | Port for the Express server | No | `3000` |
| `HOST` | Bind host for the Express server (set `127.0.0.1` for localhost-only binding) | No | `0.0.0.0` |
| `VITE_BASE_PATH` | Base path for static deployment (e.g., `/ZenJournal-AI/`) | No | `/` |
| `DISABLE_HMR` | Set to `true` to disable Vite HMR | No | Unset |

---

## 📂 Project Structure

```
ZenJournal-AI/
├── .github/workflows/deploy.yml         # Lint, test, build & GitHub Pages deploy (Node 22)
├── docs/
│   ├── README.md                        # Documentation hub & index
│   ├── ARCHITECTURE.md                  # System layers, storage schema & caching
│   ├── CODE_AUDIT.md                    # Complete audit log of defects found & fixed
│   ├── DEPLOYMENT.md                    # Full-stack Node & GitHub Pages deployment guide
│   ├── FEATURES.md                      # Detailed guide to every feature
│   └── PRIVACY_AND_SECURITY.md          # Encryption, opt-in AI & sanitization model
├── public/
│   ├── manifest.json                    # PWA web manifest
│   └── sw.js                            # Service worker (zenjournal-v2)
├── src/
│   ├── assets/images/                   # 4 bundled images for 2027 Vision Board
│   ├── components/
│   │   ├── AnalyticsModal.tsx           # On-device sentiment & writing analytics
│   │   ├── ChatOverlay.tsx              # Persistent Companion chat with context toggle
│   │   ├── EditorSection.tsx            # Tiptap editor, live toolbar, dictation, history
│   │   ├── EncryptedExportModal.tsx     # Passphrase-protected vault backup export
│   │   ├── HabitsView.tsx               # 7-day grid, streaks & 28-day strip
│   │   ├── Header.tsx                   # Navigation, focus mode & entry actions
│   │   ├── Insights.tsx                 # AI entry insights & weekly summary modal
│   │   ├── MeditationTimerModal.tsx     # Breathing timer with Web Audio chimes
│   │   ├── PromptLibraryModal.tsx       # 32 curated prompts across 8 themes
│   │   ├── SettingsModal.tsx            # Themes, fonts, AI consent, vault lock, import/export
│   │   ├── Sidebar.tsx                  # Workspace switcher, search, date & tag filters
│   │   ├── VaultLockScreen.tsx          # AES-GCM-256 vault unlock screen
│   │   ├── VisionBoardView.tsx          # 2027 Vision Board workspace & card reflection
│   │   └── VoiceDictationButton.tsx     # Web Speech API dictation button
│   ├── constants/moods.ts               # 9 preset moods
│   ├── data/
│   │   ├── promptLibrary.ts             # 8 prompt themes & 32 prompts
│   │   ├── seedEntries.ts               # 20 sample journal entries
│   │   ├── themes.ts                    # 6 accent palettes & 4 font pairings
│   │   └── visionDefaults.ts            # Starter 2027 Vision Board
│   ├── services/ai.ts                   # Client fetch wrapper for /api/ai/* routes
│   ├── utils/
│   │   ├── crypto.ts                    # Web Crypto AES-GCM-256 / PBKDF2-SHA256 helpers
│   │   ├── helpers.tsx                  # Crypto ID fallback & dark-mode search highlighting
│   │   ├── importers.ts                 # Sanitized JSON, Day One & Markdown importers
│   │   ├── journal.ts                   # Dates, streaks, HTML decoding, search & conversions
│   │   └── sentiment.ts                 # On-device sentiment helpers
│   ├── App.tsx                          # Main app state, dialogs & lazy-loaded views/modals
│   ├── index.css                        # Tailwind CSS v4 styles & theme tokens
│   ├── main.tsx                         # React entry point
│   ├── types.ts                         # Shared TypeScript interfaces
│   └── vite-env.d.ts                    # Vite client asset types
├── tests/
│   ├── journal.test.ts                  # Vitest unit tests (14 tests)
│   └── security-and-import.test.ts      # Import sanitization, vault & sentiment tests (6 tests)
├── .env.example
├── .gitignore
├── CHANGELOG.md
├── DEPLOYMENT_FIX.MD
├── LICENSE
├── README.md
├── bun.lock
├── index.html
├── metadata.json
├── package-lock.json
├── package.json
├── server.ts                            # Express server & Gemini proxy routes
├── tsconfig.json
└── vite.config.ts
```

---

## 🛠 Tech Stack

- **Frontend:** React `19.2.4` (with `React.lazy` / `Suspense` for secondary views and modals), TypeScript `5.8.3`, Vite `6.4.6` (function-based `manualChunks`: `editor`, `motion`, `ui-utils`, `react-vendor`), Tailwind CSS `4.2.1` (`@tailwindcss/typography` `0.5.19`), Motion `12.36.0`, Lucide React `0.546.0`, `date-fns` `4.1.0`
- **Editor:** Tiptap `3.35.3` (`@tiptap/react`, `starter-kit`, `placeholder`, `task-list`, `task-item`, `image`)
- **Backend Proxy:** Express `5.3.0` (`server.ts`, run in dev with `tsx` `4.21.0` and `dotenv` `17.3.1`) calling `@google/genai` `2.32.0` (`^2.4.0` in `package.json`) Interactions API with `gemini-helium` and `store: false`
- **Browser APIs:** Web Crypto API (`AES-GCM`, `PBKDF2-SHA256`), Web Speech API, Web Audio API, Canvas API (image resizing/compression), `localStorage`
- **Quality & Testing:** TypeScript compiler (`npm run lint`) and Vitest `5.1.2` (`npm test`)

---

## 🗄️ Data Persistence (`localStorage` Keys)

| Key | Contents |
|-----|----------|
| `zenjournal_entries` | Journal entries array and version history snapshots |
| `zenjournal_settings` | Theme, accent palette, font pairing, font size, autosave, AI tone, AI consent, weekly backup reminder settings |
| `zenjournal_vision_boards` | 2027 Vision Boards, cards, and milestones |
| `zenjournal_habits` | Habits list and daily completion logs |
| `zenjournal_meditation_stats` | Completed meditation timer statistics |
| `zenjournal_prompt_favorites` | Bookmarked prompt IDs |
| `zenjournal_chat_messages` | Saved AI Companion conversation thread |
| `zenjournal_encrypted_vault` | Encrypted bundle replacing the plaintext keys above when Vault Lock is active |

If stored JSON for `zenjournal_entries` or `zenjournal_vision_boards` cannot be parsed on load, the raw string is preserved under `*_corrupt_backup_<timestamp>`.

---

## 🌐 API Proxy Endpoints (`server.ts`)

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/ai/status` | `GET` | Reports `{ configured: boolean }` without revealing credentials |
| `/api/ai/insight` | `POST` | Generates structured JSON entry insight (validates output, uses accurate server-computed word count) |
| `/api/ai/prompt` | `POST` | Generates a short daily prompt from up to 5 recent entries |
| `/api/ai/chat` | `POST` | Runs Companion chat with tone selection and optional shared open-entry context |
| `/api/ai/weekly-summary` | `POST` | Combines exact server-computed mood counts with AI themes and trend analysis |

All endpoints enforce input validation, payload size limits, and `store: false`.

---

## 🚢 Deployment

### Full-Stack Hosting (with AI Proxy)
Build the frontend (`npm run build`), configure `GEMINI_API_KEY` as a server-side secret, and run `npm start` (`node server.ts`). The server serves both `dist/` and `/api/ai/*`.

### GitHub Pages (Static Frontend)
[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) runs on Node 22 with `npm run lint`, `npm test`, and `npm run build` (`VITE_BASE_PATH=/ZenJournal-AI/`) and deploys `./dist` to GitHub Pages without passing any API key. All local-first features (journaling, 2027 Vision Board, Habits, Vault Encryption, Import/Export, Prompt Library, Meditation Timer, and local Analytics) run fully in the browser on static hosts; live `/api/ai/*` routes require a Node host running `server.ts`. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) and [DEPLOYMENT_FIX.MD](DEPLOYMENT_FIX.MD) for details.

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl/Cmd + S` | Save current entry immediately |
| `Ctrl/Cmd + K` | Open sidebar and focus search bar |
| `Escape` | Close open modals, overlays, and dialogs |
| `Ctrl/Cmd + B` / `I` / `U` | Bold / Italic / Underline (inside editor) |
| `Ctrl/Cmd + Z` / `Y` | Undo / Redo (scoped per entry) |
| `Enter` / `,` | Add tag (when focused in tag input) |
| `Enter` | Send chat message (`Shift + Enter` for newline) |

---

## 🐛 Troubleshooting

### AI Features Unavailable
1. Make sure you are running `npm run dev` or `npm start` (so `server.ts` serves `/api/ai/*`).
2. Confirm AI consent is turned on in **Settings → AI Privacy & Consent**.
3. Verify `GEMINI_API_KEY` is configured in your environment or **Settings > Secrets**.

### Storage Full Warning
1. Large dropped images (>350 KB) are automatically compressed to max 1200 px JPEG (`0.78`), and images still over 1.5 MB are blocked to protect browser storage.
2. Export an encrypted backup (`.zenlock.json`) or plain JSON backup, then prune old media-heavy entries if needed.

### Stale App After Updating
1. Unregister the service worker in DevTools → **Application → Service Workers**.
2. Clear cached site data and hard-refresh (`Ctrl+Shift+R` / `Cmd+Shift+R`).

---

## 🤝 Contributing

- **Bugs:** Open an issue with steps to reproduce, expected vs. actual behavior, and browser/OS details.
- **Features:** Open an issue with the `feature-request` label describing the use case.
- **Pull Requests:** Create a branch, run `npm run lint`, `npm test`, and `npm run build`, update `README.md` and [CHANGELOG.md](CHANGELOG.md), and submit with conventional commit messages (`feat:`, `fix:`, `docs:`).

---

## 📝 License

Licensed under the **Apache License 2.0** — see [LICENSE](LICENSE) for full terms.

---

## 🙏 Acknowledgments

- **[Google Gemini](https://ai.google.dev/)** — Optional AI insights, prompts, summaries, and companion
- **[Tiptap](https://tiptap.dev/)** — Headless rich text editor
- **[Tailwind CSS](https://tailwindcss.com/)** — Utility-first styling
- **[Motion](https://motion.dev/)** — Animations
- **[Lucide](https://lucide.dev/)** — Icons
- **[date-fns](https://date-fns.org/)** — Date utilities
- **[React](https://react.dev/)** — UI library
- **[Vite](https://vite.dev/)** — Frontend build tool
- **[Express](https://expressjs.com/)** — Server-side API proxy
- **[Vitest](https://vitest.dev/)** — Unit test runner

---

## 📧 Contact & Support

- **Author:** Darshil
- **GitHub:** [@darshil0](https://github.com/darshil0)
- **LinkedIn:** [darshil-qa-lead](https://www.linkedin.com/in/darshil-qa-lead)
- **Issues:** [GitHub Issues](https://github.com/darshil0/ZenJournal-AI/issues)

---

## 🗺️ Roadmap

### Implemented
- [x] **Server-Side AI Proxy & Opt-In Consent:** Express `/api/ai/*` routes (`gemini-helium`, `store: false`) and explicit user consent
- [x] **Data Encryption:** Optional AES-GCM-256 Vault Lock, `.zenlock.json` backups, and weekly reminder
- [x] **Import Functionality:** ZenJournal JSON, Day One JSON, Markdown (`.md`), and encrypted vault imports
- [x] **Custom Themes:** 6 accent palettes, 4 font pairings, live OS theme tracking, and working editor font sizes
- [x] **Voice Journaling:** Web Speech API dictation in the editor
- [x] **Habit Tracking:** 7-day grid, live streaks, and 28-day strip
- [x] **2027 Vision Board:** Starter board, milestones, lightbox, drag/reorder, JSON export, and board/card reflection in journal
- [x] **Advanced Analytics:** On-device sentiment analysis, 7-day moving average, 28-day heatmap, and weekday cadence
- [x] **Meditation Timer:** Breathing timer with Web Audio chimes
- [x] **Prompt Library:** 32 curated prompts across 8 themes with favorites
- [x] **Automated Unit Tests:** Vitest suite covering dates, streaks, search, HTML decoding, backups, snapshots, and conversions

### Planned / Under Consideration
- [ ] **Cloud Sync:** Optional encrypted cloud backup via Google Drive/Dropbox
- [ ] **Mobile Apps:** Native iOS and Android applications
- [ ] **Collaborative Journals:** Shared journals with partners or therapists

Have an idea? [Open an issue](https://github.com/darshil0/ZenJournal-AI/issues/new?labels=feature-request) with the `feature-request` label!

---

## 📚 Documentation

- **[Documentation Index](docs/README.md)** — Complete hub for all guides
- **[Architecture](docs/ARCHITECTURE.md)** — Full-stack layers, styling, code splitting & storage schema
- **[Features Guide](docs/FEATURES.md)** — Core journaling, voice dictation, 2027 Vision Board, habits, analytics & AI
- **[Privacy & Security](docs/PRIVACY_AND_SECURITY.md)** — Vault encryption, AI opt-in, sanitization & recovery
- **[Deployment Guide](docs/DEPLOYMENT.md)** — Node hosting, GitHub Pages CI & service worker caching
- **[Codebase Audit Log](docs/CODE_AUDIT.md)** — Verified list of defects found and fixed

---

## 📊 Project Info

- **Version:** `1.1.6` (unreleased updates tracked in [CHANGELOG.md](CHANGELOG.md))
- **Documentation:** [docs/README.md](docs/README.md) · [CODE_AUDIT.md](docs/CODE_AUDIT.md)
- **License:** [Apache-2.0](LICENSE)
- **Last Updated:** December 29, 2026
