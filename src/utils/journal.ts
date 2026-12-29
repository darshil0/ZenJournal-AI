import type { ChatMessage, JournalEntry, VisionCard } from '../types';

export const MAX_INLINE_IMAGE_BYTES = 1_500_000; // ~1.5 MB raw (~2 MB base64) to protect localStorage quota

const HTML_ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&#039;': "'",
  '&apos;': "'",
  '&nbsp;': ' ',
  '&mdash;': '—',
  '&ndash;': '–',
  '&hellip;': '…',
};

export function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function decodeHtmlEntities(input: string): string {
  return input.replace(/&(amp|lt|gt|quot|#39|#039|apos|nbsp|mdash|ndash|hellip);|&#(\d+);|&#x([0-9a-f]+);/gi, (match, named, dec, hex) => {
    if (named) {
      return HTML_ENTITIES[`&${named.toLowerCase()};`] ?? match;
    }
    if (dec) {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    }
    if (hex) {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    }
    return match;
  });
}

export function stripHtmlAndDecode(html: string): string {
  if (!html) return '';
  const withoutTags = html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/(p|div|li|h[1-6]|blockquote|tr)>/gi, ' ')
    .replace(/<[^>]*>/g, '');
  return decodeHtmlEntities(withoutTags).replace(/\s+/g, ' ').trim();
}

export function countWords(html: string): number {
  const plain = stripHtmlAndDecode(html);
  if (!plain) return 0;
  return plain.split(/\s+/).filter(Boolean).length;
}

/**
 * Parses a YYYY-MM-DD string as local midnight so US time zones never shift to the previous day.
 */
export function parseLocalDateInput(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(year, month - 1, day, 0, 0, 0, 0);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

/**
 * Formats any ISO string, YYYY-MM-DD string, or Date as YYYY-MM-DD in local time.
 */
export function toLocalDateKey(input: string | Date): string {
  let d: Date;
  if (input instanceof Date) {
    d = input;
  } else {
    const localOnly = parseLocalDateInput(input);
    d = localOnly ?? new Date(input);
  }
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseJournalDate(input: string): Date {
  const localOnly = parseLocalDateInput(input);
  return localOnly ?? new Date(input);
}

/**
 * Computes consecutive journaling days ending today or yesterday in local time.
 */
export function computeStreak(
  entries: Pick<JournalEntry, 'journaledAt'>[],
  now: Date = new Date()
): number {
  if (entries.length === 0) return 0;

  const uniqueDates = Array.from(
    new Set(
      entries
        .map((e) => toLocalDateKey(e.journaledAt))
        .filter(Boolean)
    )
  ).sort((a, b) => b.localeCompare(a));

  if (uniqueDates.length === 0) return 0;

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const todayKey = toLocalDateKey(today);
  const yesterdayKey = toLocalDateKey(yesterday);

  if (uniqueDates[0] !== todayKey && uniqueDates[0] !== yesterdayKey) {
    return 0;
  }

  const dateSet = new Set(uniqueDates);
  const cursor = parseLocalDateInput(uniqueDates[0]);
  if (!cursor) return 0;

  let streak = 0;
  while (dateSet.has(toLocalDateKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function matchesDateRange(
  journaledAt: string,
  start: Date | null,
  end: Date | null
): boolean {
  if (!start || !end) return true;
  const entryKey = toLocalDateKey(journaledAt);
  const startKey = toLocalDateKey(start);
  const endKey = toLocalDateKey(end);
  if (!entryKey || !startKey || !endKey) return false;
  return entryKey >= startKey && entryKey <= endKey;
}

export interface ParsedSearchTerms {
  include: string[];
  exclude: string[];
  exact: string[];
  includeTags: string[];
  excludeTags: string[];
}

export function parseSearchQuery(query: string): ParsedSearchTerms {
  const terms: ParsedSearchTerms = {
    include: [],
    exclude: [],
    exact: [],
    includeTags: [],
    excludeTags: [],
  };

  let working = query || '';
  const exactMatches = working.match(/"([^"]+)"/g);
  if (exactMatches) {
    for (const m of exactMatches) {
      const phrase = m.slice(1, -1).trim().toLowerCase();
      if (phrase) terms.exact.push(phrase);
      working = working.replace(m, ' ');
    }
  }

  for (const part of working.split(/\s+/).filter(Boolean)) {
    if (part.startsWith('-#') && part.length > 2) {
      terms.excludeTags.push(part.slice(2).toLowerCase());
    } else if (part.startsWith('-') && part.length > 1) {
      terms.exclude.push(part.slice(1).toLowerCase());
    } else if (part.startsWith('#') && part.length > 1) {
      terms.includeTags.push(part.slice(1).toLowerCase());
    } else {
      terms.include.push(part.toLowerCase());
    }
  }

  return terms;
}

function isOneEditAway(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    edits++;
    if (edits > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else {
      i++;
      j++;
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

/**
 * Matches query terms accurately against decoded text without scattered-letter false positives.
 */
export function matchesWordTerm(haystack: string, words: string[], term: string): boolean {
  const q = term.toLowerCase();
  if (!q) return true;
  if (haystack.includes(q)) return true;
  // Allow single-character typo tolerance for terms >= 4 chars against individual words
  if (q.length >= 4) {
    return words.some((w) => w.length >= 3 && (w.startsWith(q) || isOneEditAway(w, q)));
  }
  return false;
}

export function matchesSearchQuery(
  entry: Pick<JournalEntry, 'title' | 'content' | 'tags'>,
  query: string
): boolean {
  const terms = parseSearchQuery(query);
  const fullContent = `${entry.title || ''} ${stripHtmlAndDecode(entry.content || '')}`.toLowerCase();
  const words = fullContent.split(/[^a-z0-9']+/).filter(Boolean);
  const lowerTags = (entry.tags || []).map((t) => t.toLowerCase());

  if (!terms.exact.every((phrase) => fullContent.includes(phrase))) return false;
  if (!terms.include.every((term) => matchesWordTerm(fullContent, words, term))) return false;
  if (terms.exclude.some((term) => fullContent.includes(term))) return false;
  if (!terms.includeTags.every((tag) => lowerTags.includes(tag))) return false;
  if (terms.excludeTags.some((tag) => lowerTags.includes(tag))) return false;

  return true;
}

export function isSafeUrl(url: string, allowDataImage = false): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  if (trimmed.startsWith('#')) return true;
  if (allowDataImage && /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed, 'https://example.com');
    if (allowDataImage) {
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    }
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:';
  } catch {
    return false;
  }
}

export function loadArrayWithBackup<T>(
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  key: string
): { items: T[]; corrupted: boolean } {
  const raw = storage.getItem(key);
  if (!raw) return { items: [], corrupted: false };
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return { items: parsed as T[], corrupted: false };
    }
    throw new Error('Stored value is not an array');
  } catch {
    try {
      storage.setItem(`${key}_corrupt_backup_${Date.now()}`, raw);
    } catch {
      // ignore quota errors when preserving corrupt backup
    }
    return { items: [], corrupted: true };
  }
}

/**
 * Adds a version snapshot of the entry's current title/content.
 * When `force` is true (e.g. before restoring an older version), always saves the current text
 * unless it is identical to the most recent snapshot.
 */
export function createHistorySnapshot(
  entry: JournalEntry,
  nowIso: string = new Date().toISOString(),
  force = false
): JournalEntry {
  const history = entry.history || [];
  const last = history[0];
  const isDuplicate =
    last && last.content === entry.content && last.title === entry.title;

  if (isDuplicate) return entry;

  const elapsedMs = last ? Date.parse(nowIso) - Date.parse(last.timestamp) : Infinity;
  const shouldAdd = force || !last || elapsedMs > 60_000;

  if (!shouldAdd) return entry;

  const newHistory = [
    {
      timestamp: nowIso,
      content: entry.content,
      title: entry.title,
    },
    ...history,
  ].slice(0, 10);

  return { ...entry, history: newHistory };
}

export function convertChatToEntry(
  messages: ChatMessage[],
  options?: { relatedEntryTitle?: string; nowIso?: string; id?: string }
): JournalEntry {
  const now = options?.nowIso || new Date().toISOString();
  const safeTitle = options?.relatedEntryTitle
    ? `Companion Reflection — ${options.relatedEntryTitle}`
    : `Companion Conversation (${toLocalDateKey(now)})`;

  const blocks = messages.map((msg) => {
    const speaker = msg.role === 'user' ? 'Me' : 'Companion';
    const body = escapeHtml(msg.content).replace(/\n/g, '<br/>');
    return msg.role === 'user'
      ? `<p><strong>${speaker}:</strong> ${body}</p>`
      : `<blockquote><p><strong>${speaker}:</strong> ${body}</p></blockquote>`;
  });

  blocks.push('<h3>Key Takeaway</h3><p></p>');

  return {
    id: options?.id || `chat-${Date.now()}`,
    createdAt: now,
    updatedAt: now,
    journaledAt: now,
    title: safeTitle,
    content: blocks.join(''),
    tags: ['companion'],
  };
}

export function convertVisionCardToEntry(
  card: VisionCard,
  year: number,
  options?: { nowIso?: string; id?: string }
): JournalEntry {
  const now = options?.nowIso || new Date().toISOString();
  const sections: string[] = [
    `<p><strong>${escapeHtml(String(year))} Vision · ${escapeHtml(card.category)}</strong>${card.targetQuarter ? ` · ${escapeHtml(card.targetQuarter)}` : ''}</p>`,
    card.body ? `<blockquote>${escapeHtml(card.body)}</blockquote>` : '',
  ];

  if (card.milestones && card.milestones.length > 0) {
    sections.push('<h3>Milestones</h3><ul>');
    for (const m of card.milestones) {
      sections.push(`<li>${m.done ? '[x]' : '[ ]'} ${escapeHtml(m.label)}</li>`);
    }
    sections.push('</ul>');
  }

  sections.push(
    '<h3>Reflection</h3><p>What small step this week brings this vision closer to life?</p><p></p>'
  );

  return {
    id: options?.id || `vision-card-${Date.now()}`,
    createdAt: now,
    updatedAt: now,
    journaledAt: now,
    title: `${card.title} — Vision Reflection`,
    content: sections.filter(Boolean).join(''),
    tags: ['vision', String(year), card.category.toLowerCase()],
  };
}
