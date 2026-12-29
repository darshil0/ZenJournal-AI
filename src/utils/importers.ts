import type { JournalEntry } from '../types';
import { generateId } from './helpers';
import { escapeHtml, isSafeUrl, parseLocalDateInput } from './journal';

/**
 * Removes dangerous HTML elements, inline event handlers, and unsafe URLs from imported HTML.
 */
export function sanitizeImportedHtml(rawHtml: string): string {
  if (!rawHtml) return '';

  // Remove script/style/iframe/object/embed/form elements and their contents
  let cleaned = rawHtml
    .replace(/<(script|style|iframe|object|embed|form|svg|math)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(script|style|iframe|object|embed|form|link|meta|base)[^>]*\/?>/gi, '');

  // Strip inline event handler attributes (on*=...)
  cleaned = cleaned.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');

  // Neutralize unsafe href/src attributes (e.g. javascript:, data:text/html)
  cleaned = cleaned.replace(
    /\s(href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi,
    (match, attr: string, dq: string | undefined, sq: string | undefined, bare: string | undefined) => {
      const value = (dq ?? sq ?? bare ?? '').trim();
      const isImage = attr.toLowerCase() === 'src';
      if (isSafeUrl(value, isImage)) {
        return match;
      }
      return '';
    }
  );

  return cleaned;
}

export function markdownToSafeHtml(markdown: string): string {
  const escaped = escapeHtml(markdown.replace(/\r\n/g, '\n'));
  const lines = escaped.split('\n');
  const out: string[] = [];
  let inList = false;

  const formatInline = (line: string): string => {
    return line
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label: string, url: string) => {
        const decodedUrl = url.replace(/&amp;/g, '&');
        return isSafeUrl(decodedUrl, false)
          ? `<a href="${escapeHtml(decodedUrl)}" target="_blank" rel="noopener noreferrer">${label}</a>`
          : label;
      });
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      const level = heading[1].length;
      out.push(`<h${level}>${formatInline(heading[2])}</h${level}>`);
      continue;
    }

    const listItem = line.match(/^[-*]\s+(.*)$/);
    if (listItem) {
      if (!inList) {
        out.push('<ul>');
        inList = true;
      }
      out.push(`<li>${formatInline(listItem[1])}</li>`);
      continue;
    }

    if (inList) {
      out.push('</ul>');
      inList = false;
    }

    if (line.startsWith('&gt; ')) {
      out.push(`<blockquote>${formatInline(line.slice(5))}</blockquote>`);
    } else {
      out.push(`<p>${formatInline(line)}</p>`);
    }
  }

  if (inList) out.push('</ul>');
  return out.join('');
}

function normalizeDate(input: unknown): string {
  if (typeof input === 'string' && input.trim()) {
    const localOnly = parseLocalDateInput(input);
    if (localOnly) {
      return localOnly.toISOString();
    }
    const parsed = Date.parse(input);
    if (Number.isFinite(parsed)) {
      return new Date(parsed).toISOString();
    }
  }
  return new Date().toISOString();
}

export function sanitizeImportedEntry(raw: Record<string, unknown>): JournalEntry | null {
  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  const rawContent = typeof raw.content === 'string' ? raw.content : '';
  if (!title && !rawContent.trim()) return null;

  const now = new Date().toISOString();
  const createdAt = normalizeDate(raw.createdAt || raw.journaledAt || now);
  const journaledAt = normalizeDate(raw.journaledAt || createdAt);
  const updatedAt = normalizeDate(raw.updatedAt || createdAt);
  const tags = Array.isArray(raw.tags)
    ? raw.tags
        .filter((t): t is string => typeof t === 'string')
        .map((t) => t.trim().toLowerCase().replace(/^#/, ''))
        .filter(Boolean)
    : [];

  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : generateId(),
    title: title || 'Imported Reflection',
    content: sanitizeImportedHtml(rawContent),
    tags: Array.from(new Set(tags)),
    mood: typeof raw.mood === 'string' && raw.mood.trim() ? raw.mood.trim() : undefined,
    insight: typeof raw.insight === 'string' ? raw.insight : undefined,
    createdAt,
    updatedAt,
    journaledAt,
  };
}

export function parseZenJournalJson(text: string): { entries: JournalEntry[]; format: string } {
  const parsed = JSON.parse(text) as unknown;

  // Handle plain arrays or wrapped backup objects ({ entries: [...] })
  const maybeEntries = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { entries?: unknown[] }).entries)
      ? (parsed as { entries: unknown[] }).entries
      : null;

  if (!maybeEntries) {
    throw new Error('Unrecognized JSON format. Expected a ZenJournal or Day One export.');
  }

  // Detect Day One entries by presence of `text` + `creationDate` without `content`
  const looksLikeDayOne =
    maybeEntries.length > 0 &&
    typeof maybeEntries[0] === 'object' &&
    maybeEntries[0] !== null &&
    'creationDate' in maybeEntries[0] &&
    'text' in maybeEntries[0] &&
    !('content' in maybeEntries[0]);

  if (looksLikeDayOne) {
    return parseDayOneJson({ entries: maybeEntries as Array<Record<string, unknown>> });
  }

  const entries: JournalEntry[] = [];
  for (const item of maybeEntries) {
    if (item && typeof item === 'object') {
      const sanitized = sanitizeImportedEntry(item as Record<string, unknown>);
      if (sanitized) entries.push(sanitized);
    }
  }
  return { entries, format: 'ZenJournal JSON' };
}

function parseDayOneJson(data: { entries: Array<Record<string, unknown>> }): {
  entries: JournalEntry[];
  format: string;
} {
  const entries: JournalEntry[] = [];
  for (const item of data.entries) {
    const rawText = typeof item.text === 'string' ? item.text : '';
    if (!rawText.trim()) continue;
    const lines = rawText.replace(/\r\n/g, '\n').split('\n');
    const firstHeading = lines[0]?.trim().replace(/^#+\s*/, '');
    const title = firstHeading ? firstHeading.slice(0, 80) : 'Day One Entry';
    const bodyMd = firstHeading && lines.length > 1 ? lines.slice(1).join('\n') : rawText;
    const createdAt = normalizeDate(item.creationDate);
    const updatedAt = normalizeDate(item.modifiedDate || createdAt);
    const tags = Array.isArray(item.tags)
      ? item.tags.filter((t): t is string => typeof t === 'string').map((t) => t.toLowerCase().trim()).filter(Boolean)
      : [];

    entries.push({
      id: typeof item.uuid === 'string' && item.uuid ? item.uuid : generateId(),
      title,
      content: markdownToSafeHtml(bodyMd),
      tags,
      createdAt,
      updatedAt,
      journaledAt: createdAt,
    });
  }
  return { entries, format: 'Day One JSON' };
}

export function parseMarkdownEntry(filename: string, rawText: string): JournalEntry {
  let content = rawText.replace(/\r\n/g, '\n');
  let title = filename.replace(/\.(md|markdown|txt)$/i, '').replace(/[-_]+/g, ' ').trim() || 'Markdown Entry';
  let mood: string | undefined;
  let journaledAt = new Date().toISOString();
  let tags: string[] = [];

  const fmMatch = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (fmMatch) {
    const frontmatter = fmMatch[1];
    content = fmMatch[2];
    for (const line of frontmatter.split('\n')) {
      const idx = line.indexOf(':');
      if (idx <= 0) continue;
      const key = line.slice(0, idx).trim().toLowerCase();
      const val = line.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
      if (key === 'title' && val) title = val;
      if (key === 'date' && val) journaledAt = normalizeDate(val);
      if (key === 'mood' && val) mood = val;
      if (key === 'tags' && val) {
        tags = val
          .replace(/^\[|\]$/g, '')
          .split(',')
          .map((t) => t.trim().replace(/^["'#]|["']$/g, '').toLowerCase())
          .filter(Boolean);
      }
    }
  } else {
    const h1 = content.match(/^\s*#\s+(.+)\n?/);
    if (h1) {
      title = h1[1].trim();
      content = content.slice(h1[0].length);
    }
  }

  const now = new Date().toISOString();
  return {
    id: generateId(),
    title,
    content: markdownToSafeHtml(content),
    mood,
    tags,
    createdAt: journaledAt,
    updatedAt: now,
    journaledAt,
  };
}
