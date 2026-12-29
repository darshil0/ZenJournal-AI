# Features Guide

## Core Journaling

- **Rich Text Editor (Tiptap 3):** Bold, italic, underline, bullet/numbered lists, task lists, links, inline images, and per-entry isolated undo/redo history.
- **Voice Dictation (`SpeechRecognition`):** Click **Dictate** in the editor toolbar for real-time speech-to-text entry creation with live interim status, plain-text cursor-aware spacing, safe stop on entry switch/unmount, and clear microphone error feedback.
- **Mood Tracking & Tags:** 9 preset moods (`Joyful`, `Calm`, `Anxious`, `Sad`, `Angry`, `Confused`, `Numb`, `Grateful`, `Overwhelmed`) plus custom tags with multi-tag AND filtering.
- **Auto-Save & Version History:** Debounced saves (800 ms) respecting the **Auto-Save Edits** toggle in Settings, flushed automatically on entry switch, tab hide, unload, export, or vault lock. Restoring a version always snapshots your current text first (up to 10 snapshots per entry).
- **In-App Dialogs:** Link insertion, image URL insertion, entry deletion, and chat clearing all use accessible in-app dialogs (closeable via `Escape`).
- **Advanced Search:** Supports `"exact phrases"`, `-exclusions`, `#tag`, `-#tag`, HTML entity decoding, and single-edit typo tolerance for terms of 4+ characters without scattered-letter false matches.
- **Image Drop Compression:** Dropped images larger than `350 KB` are automatically resized (max `1200 px`) and compressed to JPEG (`0.78`) client-side before enforcing the `1.5 MB` storage guard.

## 2027 Vision Board

- Dedicated workspace with a starter board and 4 bundled images.
- Add, edit, drag/reorder cards, track milestones, inspect images in a lightbox, export board JSON, and launch **Reflect in Journal** on either a full board or an individual card.

## Habit Tracker

- 7-day interactive completion grid, live streak counters, 28-day consistency strip, custom colors and weekly targets, and one-click logging into a journal entry.

## Reflection Tools & Local Analytics

- **Prompt Library:** 32 curated prompts across 8 themes with keyword search and bookmarks.
- **Reflection Timer:** Guided breathing patterns (`Box 4-4-4-4`, `Calm 4-7-8`, `Coherent 5-5`) with Web Audio chimes (properly cleaned up after playback) and a post-session reflection shortcut.
- **Writing & Sentiment Analytics:** Total words, average words/entry, best and current streaks, 7-day moving sentiment trend, sentiment balance bar, 28-day activity heatmap, and weekday cadence—computed entirely in the browser using local-timezone dates.

## Opt-In AI Features

All AI requests are off until you explicitly grant consent in the prompt, Companion drawer, or **Settings → AI Privacy & Consent**. Requests go to `server.ts` (`/api/ai/*`) using `gemini-helium` with `store: false`:

- **Entry Insights:** Mood score (1–10), mood label, **Key Themes** chips, summary, insight of the day, reflection paragraph, accurate word count, and follow-up prompt.
- **Weekly Reflection Summary:** Server-computed deterministic mood counts, session count, and top mood paired with AI-generated average mood, trend (with direction-accurate icons), and recurring themes.
- **AI Companion:** Persistent local chat history, optional open-entry context toggle, tone presets (`warm`, `clinical`, `poetic`, `direct`), preserved line breaks, auto-scroll, inline error messages, and one-click conversion into a journal entry.
- **On-Demand Daily Prompt:** Generated only when requested, never automatically on page load.

## Customization

- **Theme Mode:** Light, Dark, and live-tracking System mode.
- **Accent Palettes:** Sage, Ocean, Lavender, Terracotta, Amber, and Slate.
- **Font Pairings:** Modern Sans (Inter), Editorial Serif (Cormorant Garamond), Classic Literary (Lora), and Studio Mono (JetBrains Mono).
- **Editor Font Size:** Small (`14px`), Medium (`17px`), and Large (`20px`), with proportional heading and code scaling.
- **Keyboard Shortcuts:** `Ctrl/Cmd + S` (save), `Ctrl/Cmd + K` (open sidebar & focus search), `Escape` (close open dialog/overlay).
