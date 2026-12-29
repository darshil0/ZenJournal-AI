# Architecture

ZenJournal AI is a local-first React 19 + TypeScript application paired with a lightweight Express 5 proxy (`server.ts`) for optional, opt-in Gemini AI features.

## High-Level Layers

```text
Browser (React 19 + Tiptap 3 + Tailwind CSS 4)
  ├── Local Persistence (localStorage or AES-GCM-256 encrypted vault)
  ├── On-Device Engines (sentiment, search, streaks, canvas image compression, SpeechRecognition, Web Audio)
  ├── Service Worker (public/sw.js — zenjournal-v2)
  └── Optional Opt-In Fetch Wrapper (src/services/ai.ts)
            │
            ▼  /api/ai/* (POST/GET JSON, validated & size-limited)
Express 5 Server (server.ts)
  ├── @google/genai Interactions API (gemini-helium, store: false)
  ├── Dev mode: Vite 6 middlewareMode with HMR/WebSocket disabled
  └── Production mode: Serves built static files from dist/
```

## Key Directories

- `src/App.tsx` — Root application state, persistence orchestration, keyboard shortcuts, lazy-loaded secondary views/modals, in-app confirmation and URL input dialogs, and vault lock gate.
- `src/components/` — Modular UI views and dialogs (editor, sidebar, header, insights, chat companion, settings, vision board, habits, prompt library, meditation timer, analytics, encrypted export, vault unlock, voice dictation).
- `src/utils/` — Pure domain helpers:
  - `journal.ts` — Local date parsing (`YYYY-MM-DD`), streaks, date ranges, HTML decoding, word counting, search matching, URL safety, corrupt-data backups, version snapshots, and chat/vision conversions.
  - `crypto.ts` — Web Crypto `AES-GCM-256` / `PBKDF2-SHA256` (`210,000` iterations, capped `100k–2M` on import) vault encryption and decryption.
  - `importers.ts` — ZenJournal JSON, Day One JSON, and Markdown parsers with HTML sanitization and local date normalization.
  - `sentiment.ts` — On-device keyword sentiment scoring using `stripHtmlAndDecode`.
  - `helpers.tsx` — `crypto.getRandomValues`-backed ID generation fallback and dark-mode-aware search highlighting.
- `src/services/ai.ts` — Browser client calling `/api/ai/*` without importing `@google/genai`.
- `src/data/` — Curated prompts (`promptLibrary.ts`), 20 sample entries (`seedEntries.ts`), 6 accent palettes & 4 font pairings (`themes.ts`), and starter 2027 Vision Board (`visionDefaults.ts`).
- `tests/` — Vitest 5 unit tests (`journal.test.ts` and `security-and-import.test.ts`).

## Editor & Styling System

- Each journal entry mounts an isolated Tiptap 3 editor instance keyed by `selectedId` so undo/redo history never leaks across entries.
- `EditorSection.tsx` subscribes to `transaction` and `selectionUpdate` events so toolbar active/disabled states stay synchronized.
- Font sizes (**Small** `14px`, **Medium** `17px`, **Large** `20px`) are driven by the `--zj-editor-font-size` CSS variable via `data-editor-size` on both `:root` and the editor wrapper, with headings and code scaling proportionally in `em` units.
- Theme mode (`light`, `dark`, `system` with live `prefers-color-scheme` listener), accent palettes (`data-accent`), and font pairings (`data-font`) are applied on `document.documentElement`.

## Performance & Caching

- Secondary workspaces and modals (`VisionBoardView`, `HabitsView`, `MeditationTimerModal`, `PromptLibraryModal`, `AnalyticsModal`) load lazily via `React.lazy` and `React.Suspense`.
- `vite.config.ts` uses function-based `manualChunks` (`editor`, `motion`, `ui-utils`, `react-vendor`) to keep the main app bundle compact (`~258 KB` uncompressed before gzip).
- `public/sw.js` (`zenjournal-v2`) removes outdated caches on `activate`, bypasses `/api/` and cross-origin requests, serves HTML navigations network-first, and serves static assets stale-while-revalidate.

## `localStorage` Schema

| Key | Contents |
|-----|----------|
| `zenjournal_entries` | Journal entries array and up to 10 history snapshots per entry |
| `zenjournal_settings` | Theme, accent, font pairing, font size, autosave, AI tone, AI consent, weekly backup reminder state |
| `zenjournal_vision_boards` | 2027 Vision Boards, cards, and milestones |
| `zenjournal_habits` | Habits and completion date arrays |
| `zenjournal_meditation_stats` | Completed timer session counts and total minutes |
| `zenjournal_prompt_favorites` | Bookmarked prompt IDs |
| `zenjournal_chat_messages` | Saved AI Companion conversation |
| `zenjournal_encrypted_vault` | AES-GCM-256 encrypted payload replacing plaintext data when Vault Lock is active |

Unparseable JSON for `zenjournal_entries` or `zenjournal_vision_boards` is backed up under `*_corrupt_backup_<timestamp>` before recovering cleanly.
