import { AIInsight, ChatMessage, JournalEntry, WeeklySummary } from '../types';
import { parseJournalDate } from '../utils/journal';

export interface EntryContextPayload {
  title: string;
  mood?: string;
  tags: string[];
  content: string;
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  let data: Record<string, unknown> = {};
  try {
    data = (await response.json()) as Record<string, unknown>;
  } catch {
    // non-JSON response handled below
  }

  if (!response.ok) {
    const message =
      typeof data.error === 'string' && data.error.trim()
        ? data.error
        : `AI request failed (${response.status}).`;
    throw new Error(message);
  }

  return data as T;
}

export async function fetchAIStatus(): Promise<{ configured: boolean }> {
  try {
    const res = await fetch('/api/ai/status');
    if (!res.ok) return { configured: false };
    const data = (await res.json()) as { configured?: unknown };
    return { configured: Boolean(data.configured) };
  } catch {
    return { configured: false };
  }
}

export async function generateJournalInsight(content: string): Promise<AIInsight> {
  const data = await postJson<Partial<AIInsight>>('/api/ai/insight', { content });
  if (
    typeof data.mood_score !== 'number' ||
    typeof data.entry_summary !== 'string' ||
    typeof data.reflection !== 'string'
  ) {
    throw new Error('Received an invalid insight format from the server.');
  }
  return {
    date: data.date || new Date().toISOString().slice(0, 10),
    mood_score: data.mood_score,
    mood_label: data.mood_label || 'Reflective',
    key_themes: Array.isArray(data.key_themes) ? data.key_themes : [],
    entry_summary: data.entry_summary,
    insight_of_the_day: data.insight_of_the_day || '',
    reflection: data.reflection,
    follow_up_prompt: data.follow_up_prompt || '',
    word_count: typeof data.word_count === 'number' ? data.word_count : 0,
    session_duration_mins: typeof data.session_duration_mins === 'number' ? data.session_duration_mins : 1,
  };
}

export async function generatePersonalizedPrompt(entries: JournalEntry[]): Promise<string> {
  const recentEntries = entries.slice(0, 5).map((e) => ({
    title: e.title,
    content: e.content,
    journaledAt: e.journaledAt,
    mood: e.mood,
    tags: e.tags,
  }));
  const data = await postJson<{ prompt?: string }>('/api/ai/prompt', { entries: recentEntries });
  if (typeof data.prompt !== 'string' || !data.prompt.trim()) {
    throw new Error('Received an empty prompt from the server.');
  }
  return data.prompt.trim();
}

export async function chatWithAI(
  messages: ChatMessage[],
  tone: string = 'warm',
  entryContext?: EntryContextPayload | null
): Promise<string> {
  const data = await postJson<{ reply?: string }>('/api/ai/chat', {
    messages: messages.map((m) => ({ role: m.role, content: m.content })),
    tone,
    entryContext: entryContext || undefined,
  });
  if (typeof data.reply !== 'string' || !data.reply.trim()) {
    throw new Error('Received an empty reply from the companion.');
  }
  return data.reply.trim();
}

export async function generateWeeklySummary(entries: JournalEntry[]): Promise<WeeklySummary> {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const weekEntries = entries
    .filter((e) => parseJournalDate(e.journaledAt) >= sevenDaysAgo)
    .map((e) => ({
      title: e.title,
      content: e.content,
      mood: e.mood,
      tags: e.tags,
      journaledAt: e.journaledAt,
    }));

  if (weekEntries.length === 0) {
    return {
      avgMood: 5,
      sessionCount: 0,
      topMood: 'None',
      trend: 'Starting',
      moodDistribution: {},
      recurringThemes: [],
    };
  }

  const data = await postJson<Partial<WeeklySummary>>('/api/ai/weekly-summary', {
    entries: weekEntries,
  });

  if (typeof data.avgMood !== 'number' || typeof data.sessionCount !== 'number') {
    throw new Error('Received an invalid weekly summary from the server.');
  }

  return {
    avgMood: data.avgMood,
    sessionCount: data.sessionCount,
    topMood: data.topMood || 'None',
    trend: data.trend || 'Stable',
    moodDistribution:
      data.moodDistribution && typeof data.moodDistribution === 'object' ? data.moodDistribution : {},
    recurringThemes: Array.isArray(data.recurringThemes) ? data.recurringThemes : [],
  };
}
