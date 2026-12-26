# ZenJournal AI

> A minimalist, local-first journaling workspace with a 2027 Vision Board, habit tracking, client-side vault encryption, local mood analytics, and optional Gemini AI features.

[![Deploy to GitHub Pages](https://github.com/darshil0/ZenJournal-AI/actions/workflows/deploy.yml/badge.svg)](https://github.com/darshil0/ZenJournal-AI/actions/workflows/deploy.yml)
[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE)
[![React](https://img.shields.io/badge/React-19.0.0-blue.svg)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8.2-blue.svg)](https://www.typescriptlang.org/)

[Live Demo](https://darshil0.github.io/ZenJournal-AI/) | [Report Bug](https://github.com/darshil0/ZenJournal-AI/issues) | [Request Feature](https://github.com/darshil0/ZenJournal-AI/issues)

---

## 🌿 Vision

ZenJournal AI combines a calm, distraction-free writing surface with practical reflection tools: daily journaling, a 2027 Vision Board, habit tracking, guided prompts, a breathing timer, on-device sentiment analytics, and optional password-protected backups. Your data is stored locally in your browser by default, with optional Google Gemini AI integration when you choose to configure an API key.

---

## 🔒 Privacy & AI Data Handling

ZenJournal AI is **local-first**, not strictly offline-only when AI is enabled:

- **Stored locally:** Journal entries, settings, vision boards, habits, meditation stats, and favorite prompts live in your browser's `localStorage` with no account required.
- **What leaves your device if Gemini AI is configured:**
  - **Automatic on load:** When you have at least one entry and no daily prompt cached yet in memory, `src/App.tsx` automatically calls `generatePersonalizedPrompt(entries)`, sending up to 5 recent entries (title, first 500 characters of stripped plain text, date, mood, and tags) to the Gemini API.
  - **User-triggered actions:** Clicking **Get AI Insights** sends the **full** stripped plain text of the open entry; **Companion** sends your chat message history; **Weekly Summary** sends the past 7 days of entries (title, first 500 characters of stripped plain text, mood, tags, date).
- **Important API key warning:** `vite.config.ts` currently injects `process.env.GEMINI_API_KEY` into the **client-side JavaScript bundle** via Vite's `define` option. On any public static host (such as GitHub Pages, Vercel, or Netlify), any key passed at build time is visible to every visitor. Leave `GEMINI_API_KEY` unset for public static deployments unless requests are moved behind a server-side proxy.
- **Optional AI:** All local features (journaling, 2027 Vision Board, Habit Tracker, Prompt Library, Meditation Timer, Local Analytics, Vault Encryption, and Import/Export) work without a Gemini API key.

---

## ✨ Features

### 📝 Core Journaling
- **Rich Text Editor:** Built with Tiptap 3, supporting bold, italic, underline, lists, task lists, links, images, and placeholders.
- **Voice Dictation:** Browser-based speech-to-text entry dictation via the Web Speech API (`VoiceDictationButton.tsx`).
- **Mood Tracking:** Log your emotional state with 9 preset moods (`Joyful`, `Calm`, `Anxious`, `Sad`, `Angry`, `Confused`, `Numb`, `Grateful`, `Overwhelmed`).
- **Smart Tagging:** Organize entries with custom tags and multi-tag filtering (AND logic).
- **Version History:** Auto-saved snapshots every 60 seconds when content changes (up to 10 versions per entry) with one-click rollback.
- **Advanced Search:** Exact phrases (`"phrase"`), exclusions (`-word`), tag inclusion (`#tag`), tag exclusion (`-#tag`), and character-sequence fuzzy matching.
- **Date Navigation & Streak:** Filter entries by date/range and track your writing streak.
- **Seed Data:** 20 sample journal entries pre-loaded on first visit when no saved entries exist.

### 🖼️ 2027 Vision Board
- **Dedicated Vision Workspace:** Plan and visualize goals for 2027 inside `VisionBoardView.tsx` with a starter board featuring 4 bundled images.
- **Mood Boarding & Goal Tracking:** Organize cards, reorder items, track goal milestones, inspect items in a lightbox, export board JSON, and launch **Reflect in Journal** to turn any vision card into a writing entry.

### ✅ Habit Tracking
- **Daily Habit Grid:** Track recurring habits in a 7-day interactive grid (`HabitsView.tsx`).
- **Progress Signals:** View live streaks and a 28-day completion strip, and log reflections directly to your journal.

### 🧘 Reflection & Local Analytics
- **Prompt Library:** 32 curated prompts across 8 themes (`Gratitude`, `Clarity`, `Growth`, `Stress Relief`, `Relationships`, `Creativity`, `Evening`, `2027 Vision`) with favorites/bookmarking.
- **Meditation Timer:** Guided breathing patterns with synthesized Web Audio API chimes and a shortcut to journal afterward.
- **On-Device Analytics:** Local sentiment scoring, 7-day moving average chart, 28-day activity heatmap, and weekday cadence computed entirely in the browser (`src/utils/sentiment.ts`, `AnalyticsModal.tsx`).

### 🔐 Security, Encryption & Backups
- **Vault Lock (AES-GCM-256):** Optional passphrase-protected local vault encryption using Web Crypto API (`PBKDF2-SHA256`, 210,000 iterations) in `src/utils/crypto.ts`.
- **Encrypted Vault Export:** Download `.zenlock.json` encrypted backups via Settings or the export modal.
- **Weekly Backup Reminder:** Toggleable weekly reminder banner that nudges you to export an encrypted vault backup every 7 days.
- **Multi-Format Import & Export:** Export JSON backups and import from **ZenJournal JSON**, **Day One JSON**, **Markdown (`.md`)**, or **Encrypted Vault (`.zenlock.json`)** in Settings → Import Journal.

### 🤖 Optional AI Features (Google Gemini)
- **Entry Insights:** Structured mood score (1–10), mood label, key themes, summary, reflection paragraph, and follow-up prompt.
- **Weekly Summaries:** Mood distribution, average mood score, session count, trend label, and recurring themes for the past 7 days.
- **AI Companion:** Conversational chat overlay (`ChatOverlay.tsx`) with 4 selectable tones (`warm`, `clinical`, `poetic`, `direct`).
- **Personalized Daily Prompt:** Generates a short reflective prompt based on recent entries.

> **Known code caveats in `src/services/ai.ts`:** The client currently hardcodes `MODEL = "gemini-2.0-flash"` (flagged as deprecated/shut down — update the model ID if you need live Gemini calls), initializes the SDK with `apiKey || 'dummy-key'` when unset, and uses `additionalProperties: { type: Type.NUMBER }` inside `generateWeeklySummary`'s schema, which Gemini's structured output validator may reject.

### 🎨 Customization & UX
- **6 Accent Themes:** Sage, Ocean, Lavender, Terracotta, Amber, and Ink (`src/data/themes.ts`).
- **4 Font Pairings:** Modern Sans (Inter), Editorial Serif (Cormorant Garamond), Classic Literary (Lora), and Studio Mono (JetBrains Mono), loaded via Google Fonts in `index.html`.
- **Appearance & Sizing:** Light, Dark, or System mode plus Small, Medium, and Large editor font sizes.
- **Focus Mode:** Distraction-free writing mode hiding sidebars and chrome.
- **Responsive Layout & PWA:** Works across desktop, tablet, and mobile with a web manifest and basic service worker.

---

## 🚀 Getting Started

### Prerequisites

- **Node.js:** Version 18 or higher ([Download](https://nodejs.org/))
- **npm:** Version 8 or higher (comes with Node.js)
- **Google Gemini API Key (optional):** Only required for AI features — create one at [Google AI Studio](https://aistudio.google.com/app/apikey).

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

   Create a `.env` file in the project root (only if you want to test Gemini AI features locally):
   ```env
   GEMINI_API_KEY=your_actual_api_key_here
   ```

4. **Run the development server**
   ```bash
   npm run dev
   ```

   The app runs on `http://localhost:3000` (bound to `--host=0.0.0.0`).

5. **Type-check**
   ```bash
   npm run lint
   ```

   > Note: `npm run lint` runs `tsc --noEmit` (there is no ESLint or automated test script configured in `package.json`).

6. **Build & preview production bundle**
   ```bash
   npm run build
   npm run preview
   ```

### Available npm Scripts

| Script | Command | Description |
|--------|---------|-------------|
| `npm run dev` | `vite --port=3000 --host=0.0.0.0` | Start local Vite dev server on port 3000 |
| `npm run build` | `vite build` | Build production assets into `dist/` |
| `npm run preview` | `vite preview` | Preview the built `dist/` bundle locally |
| `npm run lint` | `tsc --noEmit` | Run TypeScript type checking |
| `npm run clean` | `rm -rf dist` | Remove the `dist/` build directory |

### Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `GEMINI_API_KEY` | Google Gemini API key (inlined into client bundle by Vite `define`) | No | `""` |
| `VITE_BASE_PATH` | Base path for static deployment (e.g., `/ZenJournal-AI/`) | No | `/` |

---

## 📂 Project Structure

```
ZenJournal-AI/
├── .github/
│   └── workflows/
│       └── deploy.yml                   # GitHub Pages build & deploy workflow
├── public/
│   ├── manifest.json                    # PWA web app manifest
│   └── sw.js                            # Service worker (cache-first shell caching)
├── src/
│   ├── assets/
│   │   └── images/                      # Bundled starter images for 2027 Vision Board
│   │       ├── vision_coastal_trail_1798306304089.jpg
│   │       ├── vision_kyoto_garden_1798306304349.jpg
│   │       ├── vision_morning_studio_1798306305472.jpg
│   │       └── vision_shared_table_1798306305357.jpg
│   ├── components/
│   │   ├── AnalyticsModal.tsx           # Local mood/sentiment analytics & heatmap
│   │   ├── ChatOverlay.tsx              # AI Companion chat overlay
│   │   ├── EditorSection.tsx            # Tiptap editor, toolbar, dictation, history
│   │   ├── EncryptedExportModal.tsx     # Passphrase-protected vault export modal
│   │   ├── HabitsView.tsx               # 7-day habit grid, streaks, 28-day strip
│   │   ├── Header.tsx                   # Top navigation, actions, and focus controls
│   │   ├── Insights.tsx                 # AI entry insight & weekly summary views
│   │   ├── MeditationTimerModal.tsx     # Breathing timer with Web Audio chimes
│   │   ├── PromptLibraryModal.tsx       # 32 curated prompts with theme filters & favorites
│   │   ├── SettingsModal.tsx            # Themes, fonts, Vault Lock, import/export, AI tone
│   │   ├── Sidebar.tsx                  # Workspace switcher, search, filters, entry list
│   │   ├── VaultLockScreen.tsx          # Encrypted vault unlock screen
│   │   ├── VisionBoardView.tsx          # 2027 Vision Board workspace
│   │   └── VoiceDictationButton.tsx     # Web Speech API dictation button
│   ├── constants/
│   │   └── moods.ts                     # 9 preset moods and emojis
│   ├── data/
│   │   ├── promptLibrary.ts             # 8 prompt themes and 32 curated prompts
│   │   ├── seedEntries.ts               # 20 sample journal entries
│   │   ├── themes.ts                    # 6 accent palettes and 4 font pairings
│   │   └── visionDefaults.ts            # Starter 2027 Vision Board data
│   ├── services/
│   │   └── ai.ts                        # Client-side @google/genai integration
│   ├── utils/
│   │   ├── crypto.ts                    # AES-GCM-256 / PBKDF2-SHA256 encryption helpers
│   │   ├── helpers.tsx                  # Shared UI/text helpers
│   │   ├── importers.ts                 # ZenJournal JSON, Day One JSON & Markdown parsers
│   │   └── sentiment.ts                 # On-device sentiment analysis helpers
│   ├── App.tsx                          # Main application state and layout
│   ├── index.css                        # Tailwind CSS v4 styles, theme & font tokens
│   ├── main.tsx                         # React entry point
│   ├── types.ts                         # Shared TypeScript interfaces
│   └── vite-env.d.ts                    # Vite client asset type definitions
├── .env.example                         # Environment variable template
├── .gitignore                           # Git ignore rules
├── CHANGELOG.md                         # Release notes and change history
├── DEPLOYMENT_FIX.MD                    # Deployment troubleshooting notes
├── index.html                           # HTML entry point & Google Fonts links
├── LICENSE                              # Apache-2.0 license
├── metadata.json                        # App metadata
├── package.json                         # Dependencies and npm scripts
├── README.md                            # Project documentation (this file)
├── tsconfig.json                        # TypeScript configuration
└── vite.config.ts                       # Vite configuration
```

---

## 🛠 Tech Stack

### Frontend & Tooling
- **[React 19](https://react.dev/)** (`19.0.0`) — UI framework
- **[TypeScript 5.8](https://www.typescriptlang.org/)** (`~5.8.2`) — Type checking via `tsc --noEmit` (`npm run lint`)
- **[Vite 6](https://vitejs.dev/)** (`^6.2.0`) — Build tool and dev server *(currently listed in both `dependencies` and `devDependencies` in `package.json`)*
- **[Tailwind CSS 4](https://tailwindcss.com/)** (`^4.1.14`) with `@tailwindcss/vite` and `@tailwindcss/typography`
- **[motion](https://motion.dev/)** (`^12.23.24`, imported from `motion/react`) — Animations
- **[Lucide React](https://lucide.dev/)** (`^0.546.0`) — Icon set
- **[date-fns](https://date-fns.org/)** (`^4.1.0`) — Date formatting and calculations

### Rich Text Editing
- **[Tiptap 3](https://tiptap.dev/)** (`^3.20.1`) — `@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-placeholder`, `@tiptap/extension-underline`, `@tiptap/extension-task-list`, `@tiptap/extension-task-item`, `@tiptap/extension-image`, `@tiptap/extension-link`

### Browser APIs (Local-First)
- **Web Crypto API** — AES-GCM-256 encryption with PBKDF2-SHA256 (210,000 iterations)
- **Web Speech API** — Optional voice-to-text dictation (browser support varies)
- **Web Audio API** — Synthesized chimes in the Meditation Timer
- **`localStorage`** — Client-side persistence

### Optional AI Integration
- **[@google/genai](https://www.npmjs.com/package/@google/genai)** (`^1.29.0`) — Official Google Gemini SDK (currently targeting `gemini-2.0-flash` in `src/services/ai.ts`)

---

## 🗄️ Data Persistence (`localStorage` Keys)

All client-side data is stored in browser `localStorage` under the following keys:

| Key | Contents |
|-----|----------|
| `zenjournal_entries` | Journal entries array (including version history snapshots) |
| `zenjournal_settings` | User preferences (theme, accent palette, font pairing, font size, AI tone, weekly backup reminder settings) |
| `zenjournal_vision_boards` | 2027 Vision Board cards, milestones, and board state |
| `zenjournal_habits` | Habits list and daily completion logs |
| `zenjournal_meditation_stats` | Completed meditation timer statistics |
| `zenjournal_prompt_favorites` | Bookmarked prompt IDs from the Prompt Library |
| `zenjournal_encrypted_vault` | Encrypted vault payload (when Vault Lock is enabled, plaintext entries, boards, habits, meditation stats, and prompt favorites keys are removed) |

If `zenjournal_vision_boards` contains unparseable JSON on load, the raw string is preserved under `zenjournal_vision_boards_corrupt_backup_<timestamp>`.

**Auto-save & Version History:**
- Edits are debounced by **1 second** before persisting to state/storage.
- Version snapshots are recorded when content changes more than **60 seconds** after the previous snapshot, keeping up to **10 versions** per entry.

---

## 🔍 AI & Search Details

### AI Insight Payload Shape

`generateJournalInsight` requests structured JSON matching:

```typescript
interface AIInsight {
  date: string;
  mood_score: number;           // 1-10 scale
  mood_label: string;           // e.g., "Calm", "Anxious"
  key_themes: string[];         // Extracted themes
  entry_summary: string;        // One-sentence summary
  insight_of_the_day: string;   // Key takeaway
  reflection: string;           // Full paragraph analysis
  follow_up_prompt: string;     // Gentle question for deeper reflection
  word_count: number;
  session_duration_mins: number;
}
```

**Payload trimming in `src/services/ai.ts`:**
- HTML tags are stripped to plain text before sending.
- `generatePersonalizedPrompt` sends up to 5 recent entries with `content` sliced to 500 characters (excluding `history` and `insight`).
- `generateWeeklySummary` sends entries from the past 7 days with `content` sliced to 500 characters (excluding `history` and `insight`).
- `generateJournalInsight` sends the **full** stripped plain text of the active entry (not truncated).

### Advanced Search Syntax

| Syntax | Example | Description |
|--------|---------|-------------|
| `"exact phrase"` | `"feeling anxious"` | Match exact phrase |
| `-word` | `-work` | Exclude entries containing "work" |
| `#tag` | `#gratitude` | Include entries tagged "gratitude" |
| `-#tag` | `-#stress` | Exclude entries tagged "stress" |
| Multiple terms | `meditation calm` | Fuzzy character-sequence match for both terms |

---

## 🚢 Deployment

### Security Notice Before Deploying

`.github/workflows/deploy.yml` passes `secrets.GEMINI_API_KEY` into `npm run build`. Because `vite.config.ts` uses `define` to replace `process.env.GEMINI_API_KEY` at build time, **any API key supplied during a static build is embedded directly in the public JavaScript bundle** and visible to anyone inspecting network traffic or build assets.

- For a **public** GitHub Pages / Vercel / Netlify site, leave `GEMINI_API_KEY` unset so all local-first features stay safe without leaking a key.
- To safely enable AI features on a public site, move Gemini API calls to a server-side proxy so the key never enters the browser bundle.

### GitHub Pages (Automated)

1. Fork or clone the repository.
2. Enable GitHub Pages under **Settings → Pages → Source: GitHub Actions**.
3. Push to `main`. `.github/workflows/deploy.yml` runs `npm ci`, builds with `VITE_BASE_PATH=/ZenJournal-AI/`, uploads `./dist`, and deploys.
4. Access your site at `https://[your-username].github.io/ZenJournal-AI/`.

### Manual Static Deployment (Vercel / Netlify)

1. Run `npm run build`.
2. Deploy the `dist/` directory to your static host:
   - **Vercel:** `vercel --prod`
   - **Netlify:** `netlify deploy --prod --dir=dist`

---

## 🔧 Configuration

### Vite (`vite.config.ts`)
- Reads `VITE_BASE_PATH` (default `/`) for subdirectory deployments such as GitHub Pages.
- Uses `define` to inline `process.env.GEMINI_API_KEY` at build time.
- Configures `@vitejs/plugin-react` and `@tailwindcss/vite`.

### Service Worker (`public/sw.js`)
- Uses a static cache name (`zenjournal-v1`) with a cache-first `fetch` handler.
- Precaches `${BASE_PATH}/`, `${BASE_PATH}/index.html`, `${BASE_PATH}/manifest.json`, and the Google Fonts stylesheet.
- **Limitations:** Hashed JS/CSS bundle files are not precached on install, and there is no `activate` handler to purge old caches. You may need to unregister the service worker or clear site data after updates.

### TypeScript (`tsconfig.json`)
- Targets `ES2022` with `DOM` / `DOM.Iterable` libs, `react-jsx`, `moduleResolution: "bundler"`, `isolatedModules: true`, and `noEmit: true`.
- `strict` mode is not enabled.

---

## 🎯 Usage Guide

### Creating & Managing Entries
1. Click **+** in the sidebar or press `Ctrl/Cmd + N`.
2. Select a mood, enter a title, and write using the Tiptap toolbar or **Voice Dictation** (in supported browsers).
3. Add tags by typing and pressing `Enter` or `,`.
4. Entries auto-save after 1 second of inactivity, or press `Ctrl/Cmd + S` to save immediately.

### Using the 2027 Vision Board & Habit Tracker
- Switch between **Journal**, **Vision**, and **Habits** from the sidebar navigation.
- In **Vision**, add or reorder cards, update goal milestones, export board JSON, or click **Reflect in Journal**.
- In **Habits**, check off daily completions in the 7-day grid and monitor streaks and the 28-day strip.

### Vault Encryption & Backups
1. Open **Settings** to enable **Vault Lock** with a passphrase (AES-GCM-256).
2. Enable or disable the **weekly encrypted backup reminder** banner in Settings.
3. Export a `.zenlock.json` encrypted vault backup or standard JSON backup regularly.
4. Restore or migrate data via **Settings → Import Journal** (supports ZenJournal JSON, Day One JSON, Markdown `.md`, and `.zenlock.json`).

### Prompt Library, Meditation Timer & Analytics
- Open **Prompts** from the sidebar to browse 32 prompts across 8 themes and save favorites.
- Open **Timer** for guided breathing sessions with optional chimes and a journal shortcut.
- Open **Analytics** to view local sentiment trends, the 7-day moving average chart, 28-day heatmap, and weekday writing cadence.

### Optional AI Insights & Companion
- **Get AI Insights:** Analyze the active entry (requires a valid `GEMINI_API_KEY` and a supported Gemini model).
- **Companion:** Chat with the reflective overlay using your chosen AI tone in Settings (`warm`, `clinical`, `poetic`, `direct`).
- **Weekly Summary:** Generate a 7-day AI reflection summary.

### Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl/Cmd + N` | Create new entry |
| `Ctrl/Cmd + S` | Save current entry |
| `Ctrl/Cmd + F` | Focus sidebar search bar |
| `Escape` | Close open modals/overlays |
| `Enter` / `,` | Add tag (when focused in the tag input) |
| `Enter` | Send chat message (`Shift + Enter` for newline) |

Standard Tiptap editor shortcuts (such as `Ctrl/Cmd + B`, `Ctrl/Cmd + I`, `Ctrl/Cmd + U`, `Ctrl/Cmd + Z`, `Ctrl/Cmd + Y`) also apply when focused inside the editor.

---

## 🐛 Troubleshooting

### AI Features Not Working
1. Verify `GEMINI_API_KEY` is set in `.env` and valid at [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Check the browser console for API errors — note that `src/services/ai.ts` currently targets `gemini-2.0-flash` (which needs updating to a supported model if shut down) and passes `additionalProperties` in `generateWeeklySummary`.
3. Never commit or expose a real API key in a public static build.

### Blank Screen on GitHub Pages
1. Verify `VITE_BASE_PATH` matches your repository path (e.g., `/ZenJournal-AI/`) in `.github/workflows/deploy.yml`.
2. Ensure GitHub Pages source is set to **GitHub Actions**.
3. Hard-refresh (`Ctrl+Shift+R` / `Cmd+Shift+R`) and check GitHub Actions build logs.

### Data Not Persisting
1. Avoid incognito/private browsing windows (which wipe `localStorage` on close).
2. Check browser storage quota (typically 5–10 MB — large embedded images can exhaust it quickly).
3. Back up regularly using **Settings → Export Encrypted Vault** or JSON export, and restore via **Settings → Import Journal**.

### Stale App After Updates (Service Worker)
1. Open DevTools → **Application → Service Workers → Unregister**.
2. Clear cached site data and hard-refresh (`Ctrl+Shift+R` / `Cmd+Shift+R`).
3. Update `CACHE_NAME` in `public/sw.js` when modifying cached shell files.

---

## 🤝 Contributing

Contributions are welcome:

- **Reporting bugs:** Open an issue with steps to reproduce, expected vs. actual behavior, browser/OS details, and screenshots if helpful.
- **Suggesting features:** Open an issue with the `feature-request` label describing the use case.
- **Submitting pull requests:** Fork the repo, create a branch (`git checkout -b feature/your-feature`), run `npm run lint` and `npm run build`, update `README.md` and `CHANGELOG.md` for user-facing changes, and open a PR using conventional commit messages (`feat:`, `fix:`, `docs:`).

---

## 📝 License

Licensed under the **Apache License 2.0** — see [LICENSE](LICENSE) for full terms.

---

## 🙏 Acknowledgments

- **[Google Gemini](https://ai.google.dev/)** — Optional AI insights, prompts, summaries, and companion
- **[Tiptap](https://tiptap.dev/)** — Headless rich text editor
- **[Tailwind CSS](https://tailwindcss.com/)** — Utility-first styling
- **[motion](https://motion.dev/)** — Animations
- **[Lucide](https://lucide.dev/)** — Icons
- **[React](https://react.dev/)** — UI library

---

## 📧 Contact & Support

- **Author:** Darshil
- **GitHub:** [@darshil0](https://github.com/darshil0)
- **LinkedIn:** [darshil-qa-lead](https://linkedin.com/in/darshil-qa-lead)
- **Issues:** [GitHub Issues](https://github.com/darshil0/ZenJournal-AI/issues)

---

## 🗺️ Roadmap

### Implemented
- [x] **Data Encryption:** Optional AES-GCM-256 Vault Lock, `.zenlock.json` backups, and weekly backup reminder
- [x] **Import Functionality:** ZenJournal JSON, Day One JSON, Markdown (`.md`), and encrypted vault imports
- [x] **Custom Themes:** 6 accent palettes, 4 font pairings, dark/light/system themes, and editor font sizing
- [x] **Voice Journaling:** Web Speech API dictation in the editor
- [x] **Habit Tracking:** 7-day grid, live streaks, and 28-day strip
- [x] **2027 Vision Board:** Starter vision board, goal milestones, lightbox, drag/reorder, JSON export, and Reflect in Journal
- [x] **Advanced Analytics:** On-device sentiment analysis, 7-day moving average, 28-day heatmap, and weekday cadence
- [x] **Meditation Timer:** Breathing timer with Web Audio chimes
- [x] **Prompt Library:** 32 curated prompts across 8 themes with favorites

### Planned / Under Consideration
- [ ] **Cloud Sync:** Optional encrypted cloud backup via Google Drive/Dropbox
- [ ] **Mobile Apps:** Native iOS and Android applications
- [ ] **Collaborative Journals:** Shared journals with partners or therapists

Have an idea? [Open an issue](https://github.com/darshil0/ZenJournal-AI/issues) with the `feature-request` label!

---

## 📊 Project Info

- **Version:** 1.1.6
- **License:** Apache-2.0
- **Last Updated:** December 26, 2026
