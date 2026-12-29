import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const MODEL = 'gemini-helium';
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const PLACEHOLDER_KEYS = new Set([
  '',
  'undefined',
  'dummy-key',
  'MY_GEMINI_API_KEY',
  'your_api_key_here',
  'your_actual_api_key_here',
]);

function getConfiguredApiKey(): string | null {
  const raw = (process.env.GEMINI_API_KEY || '').trim();
  if (!raw || PLACEHOLDER_KEYS.has(raw)) return null;
  return raw;
}

function createAiClient(): GoogleGenAI | null {
  const apiKey = getConfiguredApiKey();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function stripHtml(html: string): string {
  return String(html || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function clampString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function extractApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err || 'Unknown AI error');
  if (/API_KEY_INVALID|API key not valid|PERMISSION_DENIED/i.test(raw)) {
    return {
      status: 403,
      message: 'The Gemini API key could not be validated. Please check Settings > Secrets.',
    };
  }
  if (/RESOURCE_EXHAUSTED|429|quota/i.test(raw)) {
    return {
      status: 429,
      message: 'AI quota reached. Please wait a moment and try again.',
    };
  }
  if (/NOT_FOUND|404/i.test(raw)) {
    return {
      status: 502,
      message: 'The configured AI model is unavailable right now.',
    };
  }
  return { status: 502, message: 'AI request failed. Please try again shortly.' };
}

const INSIGHT_SCHEMA = {
  type: 'object',
  properties: {
    date: { type: 'string' },
    mood_score: { type: 'number' },
    mood_label: { type: 'string' },
    key_themes: {
      type: 'array',
      items: { type: 'string' },
    },
    entry_summary: { type: 'string' },
    insight_of_the_day: { type: 'string' },
    reflection: { type: 'string' },
    follow_up_prompt: { type: 'string' },
    word_count: { type: 'number' },
    session_duration_mins: { type: 'number' },
  },
  required: [
    'date',
    'mood_score',
    'mood_label',
    'key_themes',
    'entry_summary',
    'insight_of_the_day',
    'reflection',
    'follow_up_prompt',
    'word_count',
    'session_duration_mins',
  ],
};

const WEEKLY_SUMMARY_SCHEMA = {
  type: 'object',
  properties: {
    avgMood: { type: 'number' },
    trend: { type: 'string' },
    recurringThemes: {
      type: 'array',
      items: { type: 'string' },
    },
  },
  required: ['avgMood', 'trend', 'recurringThemes'],
};

const TONE_MAP: Record<string, string> = {
  warm: 'Gentle, warm, curious, and non-judgmental. Speak like a deeply empathetic friend.',
  clinical: 'Analytical, objective, and professional. Focus on behavioral patterns and psychological insights.',
  poetic: 'Metaphorical, lyrical, and evocative. Use imagery and philosophical reflections.',
  direct: 'Concise, straightforward, and practical. Focus on clarity and actionable thoughts.',
};

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/ai/status', (_req, res) => {
    res.json({ configured: Boolean(getConfiguredApiKey()) });
  });

  app.post('/api/ai/insight', async (req, res) => {
    const ai = createAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const rawContent = req.body?.content;
    if (typeof rawContent !== 'string') {
      res.status(400).json({ error: 'Entry content must be a string.' });
      return;
    }

    const plainText = stripHtml(rawContent).slice(0, 12000);
    if (!plainText) {
      res.status(400).json({ error: 'Write something in your entry before requesting insights.' });
      return;
    }

    const actualWords = plainText.split(/\s+/).filter(Boolean).length;
    const systemInstruction = `You are ZenJournal AI — a warm, emotionally intelligent journaling companion.
Your goal is to help users reflect, process emotions, and grow through mindful writing.
Analyze the journal entry and return valid JSON with:
- date: YYYY-MM-DD
- mood_score: number between 1 and 10
- mood_label: concise mood label
- key_themes: 2 to 5 concise themes
- entry_summary: one sentence
- insight_of_the_day: one sentence
- reflection: a thoughtful paragraph
- follow_up_prompt: one gentle open-ended question
- word_count: approximate integer word count (actual word count is ${actualWords})
- session_duration_mins: estimated writing minutes (at least 1)`;

    try {
      const interaction = await ai.interactions.create({
        model: MODEL,
        input: `Analyze this journal entry:\n\n"""${plainText}"""`,
        system_instruction: systemInstruction,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: INSIGHT_SCHEMA,
        },
      });

      const text = interaction.output_text?.trim();
      if (!text) {
        res.status(502).json({ error: 'No insight returned from AI.' });
        return;
      }

      const parsed = JSON.parse(text) as Record<string, unknown>;
      const moodScoreNum = Number(parsed.mood_score);
      const insight = {
        date: clampString(parsed.date, 20) || new Date().toISOString().slice(0, 10),
        mood_score: Number.isFinite(moodScoreNum) ? Math.min(10, Math.max(1, moodScoreNum)) : 5,
        mood_label: clampString(parsed.mood_label, 40) || 'Reflective',
        key_themes: Array.isArray(parsed.key_themes)
          ? parsed.key_themes.map((t) => clampString(t, 40)).filter(Boolean).slice(0, 8)
          : [],
        entry_summary: clampString(parsed.entry_summary, 400),
        insight_of_the_day: clampString(parsed.insight_of_the_day, 400),
        reflection: clampString(parsed.reflection, 1600),
        follow_up_prompt: clampString(parsed.follow_up_prompt, 400),
        word_count: actualWords,
        session_duration_mins: Math.max(1, Math.round(Number(parsed.session_duration_mins) || actualWords / 30)),
      };

      res.json(insight);
    } catch (err) {
      console.error('AI insight error:', err instanceof Error ? err.message : String(err));
      const { status, message } = extractApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/prompt', async (req, res) => {
    const ai = createAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const rawEntries = Array.isArray(req.body?.entries) ? req.body.entries : [];
    const recentEntries = rawEntries.slice(0, 5).map((e: Record<string, unknown>) => ({
      title: clampString(e?.title, 120),
      content: stripHtml(typeof e?.content === 'string' ? e.content : '').slice(0, 500),
      date: clampString(e?.journaledAt, 40),
      mood: clampString(e?.mood, 30),
      tags: Array.isArray(e?.tags)
        ? e.tags.map((t) => clampString(t, 30)).filter(Boolean).slice(0, 10)
        : [],
    }));

    const systemInstruction = `You are ZenJournal AI. Based on the user's recent journal entries, generate ONE deeply personal, reflective writing prompt for today.
Reference recurring themes, emotional patterns, or unresolved thoughts. Be warm and concise (under 30 words). Return only the prompt sentence.`;

    try {
      const interaction = await ai.interactions.create({
        model: MODEL,
        input:
          recentEntries.length > 0
            ? `Recent entries:\n${JSON.stringify(recentEntries)}`
            : 'The user has not written any entries yet. Offer a gentle opening prompt for today.',
        system_instruction: systemInstruction,
        store: false,
      });

      const prompt = interaction.output_text?.trim();
      if (!prompt) {
        res.status(502).json({ error: 'No prompt returned from AI.' });
        return;
      }

      res.json({ prompt: clampString(prompt, 300) });
    } catch (err) {
      console.error('AI prompt error:', err instanceof Error ? err.message : String(err));
      const { status, message } = extractApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/chat', async (req, res) => {
    const ai = createAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const messages = rawMessages
      .slice(-24)
      .map((m: Record<string, unknown>) => ({
        role: m?.role === 'assistant' ? 'assistant' : 'user',
        content: clampString(m?.content, 3000),
      }))
      .filter((m: { content: string }) => m.content.length > 0);

    if (messages.length === 0) {
      res.status(400).json({ error: 'At least one chat message is required.' });
      return;
    }

    const toneKey = typeof req.body?.tone === 'string' && req.body.tone in TONE_MAP ? req.body.tone : 'warm';
    const rawCtx = req.body?.entryContext;
    let contextBlock = '';
    if (rawCtx && typeof rawCtx === 'object') {
      const ctxTitle = clampString((rawCtx as Record<string, unknown>).title, 150);
      const ctxMood = clampString((rawCtx as Record<string, unknown>).mood, 40);
      const ctxTags = Array.isArray((rawCtx as Record<string, unknown>).tags)
        ? ((rawCtx as Record<string, unknown>).tags as unknown[])
            .map((t) => clampString(t, 30))
            .filter(Boolean)
            .slice(0, 10)
        : [];
      const ctxContent = stripHtml(
        typeof (rawCtx as Record<string, unknown>).content === 'string'
          ? ((rawCtx as Record<string, unknown>).content as string)
          : ''
      ).slice(0, 2000);

      if (ctxTitle || ctxContent) {
        contextBlock = `\n\nOPEN JOURNAL ENTRY CONTEXT (the user chose to share this with you):\nTitle: ${ctxTitle || 'Untitled'}\nMood: ${ctxMood || 'Unspecified'}\nTags: ${ctxTags.join(', ') || 'None'}\nExcerpt: """${ctxContent}"""`;
      }
    }

    const systemInstruction = `You are ZenJournal AI — a deeply empathetic, emotionally intelligent journaling companion.
Tone: ${TONE_MAP[toneKey]}
Guidelines:
- Validate the user's feelings before offering perspectives or questions.
- Mirror their pace and tone naturally; keep responses readable with line breaks when helpful.
- Reference earlier turns or the shared journal entry context naturally when relevant.
- End with one gentle, open-ended question when appropriate.
- Never diagnose, give medical advice, or tell the user what they "should" do. Avoid phrases like "As an AI...".${contextBlock}`;

    const transcript = messages
      .map((m: { role: string; content: string }) =>
        `${m.role === 'assistant' ? 'Companion' : 'User'}: ${m.content}`
      )
      .join('\n\n');

    try {
      const interaction = await ai.interactions.create({
        model: MODEL,
        input: `Conversation so far:\n\n${transcript}\n\nRespond directly as Companion (do not prefix with "Companion:").`,
        system_instruction: systemInstruction,
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'No response returned from AI.' });
        return;
      }

      res.json({ reply });
    } catch (err) {
      console.error('AI chat error:', err instanceof Error ? err.message : String(err));
      const { status, message } = extractApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/weekly-summary', async (req, res) => {
    const ai = createAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const rawEntries = Array.isArray(req.body?.entries) ? req.body.entries : [];
    const weekEntries = rawEntries
      .slice(0, 50)
      .map((e: Record<string, unknown>) => ({
        title: clampString(e?.title, 120),
        content: stripHtml(typeof e?.content === 'string' ? e.content : '').slice(0, 500),
        mood: clampString(e?.mood, 30),
        tags: Array.isArray(e?.tags)
          ? e.tags.map((t) => clampString(t, 30)).filter(Boolean).slice(0, 10)
          : [],
        journaledAt: clampString(e?.journaledAt, 40),
      }));

    if (weekEntries.length === 0) {
      res.json({
        avgMood: 5,
        sessionCount: 0,
        topMood: 'None',
        trend: 'Starting',
        moodDistribution: {},
        recurringThemes: [],
      });
      return;
    }

    // Compute exact deterministic stats on the server (avoids unsupported additionalProperties schema)
    const moodDistribution: Record<string, number> = {};
    for (const entry of weekEntries) {
      const moodLabel = entry.mood || 'Unspecified';
      moodDistribution[moodLabel] = (moodDistribution[moodLabel] || 0) + 1;
    }
    const topMood =
      Object.entries(moodDistribution).sort((a, b) => b[1] - a[1])[0]?.[0] || 'None';

    const systemInstruction = `Analyze these journal entries from the past 7 days and return valid JSON with:
- avgMood: number between 1 and 10
- trend: one of "Improving", "Stable", "Declining", or "Starting"
- recurringThemes: 2 to 6 concise recurring themes`;

    try {
      const interaction = await ai.interactions.create({
        model: MODEL,
        input: `Entries from the past 7 days:\n${JSON.stringify(weekEntries)}`,
        system_instruction: systemInstruction,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: WEEKLY_SUMMARY_SCHEMA,
        },
      });

      const text = interaction.output_text?.trim();
      if (!text) {
        res.status(502).json({ error: 'No summary returned from AI.' });
        return;
      }

      const parsed = JSON.parse(text) as Record<string, unknown>;
      const avgMoodNum = Number(parsed.avgMood);
      const allowedTrends = new Set(['Improving', 'Stable', 'Declining', 'Starting']);
      const trend =
        typeof parsed.trend === 'string' && allowedTrends.has(parsed.trend)
          ? parsed.trend
          : 'Stable';

      res.json({
        avgMood: Number.isFinite(avgMoodNum) ? Math.min(10, Math.max(1, avgMoodNum)) : 5,
        sessionCount: weekEntries.length,
        topMood,
        trend,
        moodDistribution,
        recurringThemes: Array.isArray(parsed.recurringThemes)
          ? parsed.recurringThemes.map((t) => clampString(t, 40)).filter(Boolean).slice(0, 8)
          : [],
      });
    } catch (err) {
      console.error('AI weekly summary error:', err instanceof Error ? err.message : String(err));
      const { status, message } = extractApiError(err);
      res.status(status).json({ error: message });
    }
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });

    // Vite 6 still injects transport.connect(...) into /@vite/client even when hmr/ws are false
    // in middlewareMode, which triggers unhandled WebSocket rejections behind the preview proxy.
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const patched = result.code.replace(
          'transport.connect(createHMRHandler(handleMessage));',
          '/* HMR WebSocket disabled in middleware mode */'
        );
        res.type('application/javascript').send(patched);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('/{*splat}', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('Server error:', err instanceof Error ? err.message : String(err));
    if (!res.headersSent) {
      res.status(500).json({ error: 'Unexpected server error.' });
    }
  });

  app.listen(PORT, HOST, () => {
    console.log(`ZenJournal AI server listening on http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
