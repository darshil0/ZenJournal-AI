# ZenJournal AI

> A minimalist, privacy-first AI journaling app for daily reflections and personalized insights.

[![Deploy to GitHub Pages](https://github.com/darshil0/ZenJournal-AI/actions/workflows/deploy.yml/badge.svg)](https://github.com/darshil0/ZenJournal-AI/actions/workflows/deploy.yml)
[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE)
[![React](https://img.shields.io/badge/React-19-blue.svg)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue.svg)](https://www.typescriptlang.org/)

[Live Demo](https://darshil0.github.io/ZenJournal-AI/) | [Report Bug](https://github.com/darshil0/ZenJournal-AI/issues) | [Request Feature](https://github.com/darshil0/ZenJournal-AI/issues)

---

## 🌿 Vision

ZenJournal AI is designed to be a sanctuary for your thoughts. It combines the simplicity of a traditional journal with the power of modern AI to help you uncover patterns, process emotions, and cultivate mindfulness. Your entries stay private, stored locally in your browser, while AI insights help you gain deeper self-awareness.

## ✨ Features

### 📝 Core Journaling
- **Rich Text Editor:** Built with Tiptap, supporting bold, italic, underline, lists, task lists, links, images, and more
- **Mood Tracking:** Log your emotional state with 9 preset moods (Joyful, Calm, Anxious, Sad, Angry, Confused, Numb, Grateful, Overwhelmed)
- **Smart Tagging:** Organize entries with custom tags and multi-tag filtering (AND logic)
- **Version History:** Auto-saved snapshots of your entries with one-click rollback
- **Advanced Search:** Support for exact phrases (`"phrase"`), word exclusion (`-word`), tag inclusion (`#tag`), and tag exclusion (`-#tag`)

### 🤖 AI-Powered Insights
- **Entry Analysis:** Get instant mood scores (1-10), key themes, summaries, and reflective insights for each entry
- **Weekly Summaries:** Visualize emotional trends, mood distribution, and recurring themes over the past 7 days
- **AI Companion:** Warm, empathetic chat companion to help process thoughts in real time
- **Personalized Prompts:** Daily writing prompts generated from your journal history and patterns
- **Follow-up Questions:** AI-generated prompts to deepen reflection and explore emotions further

### 🎨 User Experience
- **Focus Mode:** Distraction-free writing environment that hides all sidebars and UI chrome
- **Dark Mode:** Full dark theme support with system preference detection
- **Responsive Design:** Seamless experience across desktop, tablet, and mobile devices
- **Keyboard Shortcuts:**
  - `Ctrl/Cmd + N`: New entry
  - `Ctrl/Cmd + S`: Save entry
  - `Ctrl/Cmd + F`: Focus search
  - `Escape`: Close modals
- **Date Navigation:** Jump to specific dates or filter by Last 7 Days, This Month, or custom ranges
- **Writing Streak:** Track your daily journaling consistency with a visible streak counter

### 🔒 Privacy & Data
- **Local Storage:** All journal entries are stored in browser localStorage. Nothing is saved on a server. Only the text sent for AI analysis goes to the Google Gemini API.
- **Export Functionality:** Download your entire journal as JSON for backup or migration
- **No Account Required:** Start journaling immediately with zero signup friction
- **Offline Capable:** Progressive Web App (PWA) with a service worker for offline access (AI features require a connection)

### 🎯 Customization
- **Font Size Control:** Small, Medium, Large options for comfortable reading
- **Theme Selection:** Light, Dark, or System-based theme switching
- **AI Tone Settings:** Choose between Warm & Empathetic, Clinical & Analytical, Poetic & Metaphorical, or Direct & Concise
- **Seed Data:** 20 pre-populated sample entries to explore features immediately

---

## 🚀 Getting Started

### Prerequisites

- **Node.js:** Version 18 or higher ([Download](https://nodejs.org/))
- **npm:** Version 8 or higher (comes with Node.js)
- **Google Gemini API Key:** Free tier available at [Google AI Studio](https://aistudio.google.com/app/apikey)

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

3. **Set up environment variables**

   Create a `.env` file in the project root:
   ```env
   GEMINI_API_KEY=your_actual_api_key_here
   ```

   **Important:** Replace `your_actual_api_key_here` with your actual Gemini API key from [Google AI Studio](https://aistudio.google.com/app/apikey).

   > **Security note:** A `GEMINI_API_KEY` bundled into a client-side app is visible to anyone who loads the site. Use a restricted key and set a quota limit in Google AI Studio.

4. **Run the development server**
   ```bash
   npm run dev
   ```

   The app will be available at `http://localhost:3000`

5. **Build for production**
   ```bash
   npm run build
   ```

   The production build will be in the `dist/` directory.

6. **Preview production build**
   ```bash
   npm run preview
   ```

### Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `GEMINI_API_KEY` | Google Gemini API key for AI features | Yes | None |
| `VITE_BASE_PATH` | Base path for deployment (e.g., `/ZenJournal-AI/`) | No | `/` |

---

## 📂 Project Structure
