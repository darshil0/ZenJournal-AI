# Privacy & Security

## Local-First Storage

By default, all journal entries, 2027 Vision Boards, habits, meditation statistics, favorite prompts, and companion chat messages stay strictly inside your browser's `localStorage`.

- **Quota Protection:** Dropped images over `350 KB` are compressed client-side, and inline images exceeding `1.5 MB` after compression are blocked. Storage quota errors surface a visible warning banner without discarding in-memory edits.
- **Corrupt Data Recovery:** If `zenjournal_entries` or `zenjournal_vision_boards` contains unreadable JSON on load, the raw string is preserved under `*_corrupt_backup_<timestamp>` so original data can be recovered.
- **Cross-Tab Sync:** Listens to the browser `storage` event so updates in another tab stay synchronized.

## AES-GCM-256 Vault Encryption

Enable **Vault Lock** in **Settings → Data Encryption** to encrypt stored data locally using the Web Crypto API:

- **Algorithm:** `AES-GCM` (256-bit key, random 12-byte IV per save).
- **Key Derivation:** `PBKDF2-SHA256` with a random 16-byte salt and `210,000` iterations.
- **Validation Bounds:** On import/unlock, `isEncryptedVaultPayload` enforces `100,000 <= iterations <= 2,000,000` and `decryptVaultBackup` handles malformed base64 inside `try/catch` to return clean error messages.
- **Encrypted Backups & Weekly Reminder:** Export `.zenlock.json` backups anytime and enable the Settings toggle to display a subtle weekly reminder banner when a backup is due.

## Opt-In Server-Side AI Proxy

- `GEMINI_API_KEY` is read exclusively by `server.ts` from `process.env` and never bundled into client assets in `dist/`.
- Zero requests are sent to `/api/ai/*` until the user explicitly enables AI consent (`aiConsentGranted`).
- All Interactions API calls pass `store: false`, validate inputs, enforce a `1 MB` JSON body cap, and return structured errors without leaking secrets or stack traces.
- `GET /api/ai/status` only reports `{ configured: boolean }`.

## Safe Rendering & Input Sanitization

- **Imported HTML Sanitization (`src/utils/importers.ts`):** `sanitizeImportedHtml` removes `<script>`, `<style>`, `<iframe>`, `<object>`, `<embed>`, `<form>`, `<svg>`, `<math>`, inline `on*` event handlers, and unsafe `href`/`src` protocols on imported JSON entries.
- **Markdown Import Escaping:** `markdownToSafeHtml` escapes raw HTML before formatting headings, lists, blockquotes, inline styles, and validated links (`http:`, `https:`, `mailto:`).
- **URL Validation (`isSafeUrl`):** Enforced on editor link/image dialogs and markdown links.
- **HTML Escaping (`escapeHtml`):** Applied when generating entries from AI reflections, Companion chats, prompts, and Vision Board cards.
- **In-App Dialogs & Clipboard Safety:** Replaces browser `window.confirm`/`window.prompt` calls with accessible React dialogs and handles clipboard API rejections cleanly.
- **Startup Error Handler (`index.html`):** Uses safe DOM construction gated on `data-mounted="true"`.

## Dependency Audit & Host Binding (`ZJ-15`)

Non-breaking `npm audit fix` updates resolved all high and critical findings (`0 high`, `0 critical` via `npm audit --omit=dev --audit-level=high`; 1 low `esbuild` Windows-only dev item and 2 moderate `postcss-selector-parser` findings under `@tailwindcss/typography` remain because clearing them requires a breaking downgrade). `server.ts` reads `process.env.HOST` (defaulting to `0.0.0.0` for container compatibility; set `HOST=127.0.0.1` when self-hosting locally).
