import { describe, it, expect } from 'vitest';
import {
  computeStreak,
  convertChatToEntry,
  convertVisionCardToEntry,
  countWords,
  createHistorySnapshot,
  isSafeUrl,
  loadArrayWithBackup,
  matchesDateRange,
  matchesSearchQuery,
  parseLocalDateInput,
  stripHtmlAndDecode,
  toLocalDateKey,
} from '../src/utils/journal';
import type { JournalEntry } from '../src/types';

function makeEntry(overrides: Partial<JournalEntry> = {}): JournalEntry {
  const now = '2026-12-29T12:00:00.000Z';
  return {
    id: 'e1',
    createdAt: now,
    updatedAt: now,
    journaledAt: '2026-12-29',
    title: 'Sample',
    content: '<p>Hello world</p>',
    tags: [],
    ...overrides,
  };
}

describe('local date parsing and streaks', () => {
  it('parses YYYY-MM-DD as local midnight without shifting day', () => {
    const parsed = parseLocalDateInput('2026-12-29');
    expect(parsed).not.toBeNull();
    expect(parsed!.getFullYear()).toBe(2026);
    expect(parsed!.getMonth()).toBe(11);
    expect(parsed!.getDate()).toBe(29);
    expect(toLocalDateKey(parsed!)).toBe('2026-12-29');
  });

  it('rejects invalid calendar dates like 2026-02-30', () => {
    expect(parseLocalDateInput('2026-02-30')).toBeNull();
    expect(parseLocalDateInput('not-a-date')).toBeNull();
  });

  it('computes multi-day streak correctly across consecutive local date-only entries', () => {
    const now = new Date(2026, 11, 29, 10, 0, 0);
    const entries = [
      { journaledAt: '2026-12-29' },
      { journaledAt: '2026-12-28' },
      { journaledAt: '2026-12-28' }, // duplicate same day should count once
      { journaledAt: '2026-12-27' },
    ];
    expect(computeStreak(entries, now)).toBe(3);
  });

  it('keeps streak alive when most recent entry was yesterday', () => {
    const now = new Date(2026, 11, 29, 10, 0, 0);
    const entries = [{ journaledAt: '2026-12-28' }, { journaledAt: '2026-12-27' }];
    expect(computeStreak(entries, now)).toBe(2);
  });

  it('returns 0 when most recent entry is older than yesterday', () => {
    const now = new Date(2026, 11, 29, 10, 0, 0);
    expect(computeStreak([{ journaledAt: '2026-12-26' }], now)).toBe(0);
    expect(computeStreak([], now)).toBe(0);
  });

  it('matches single-day and range date filters in local time', () => {
    const day = parseLocalDateInput('2026-12-29')!;
    const prev = parseLocalDateInput('2026-12-28')!;
    expect(matchesDateRange('2026-12-29', day, day)).toBe(true);
    expect(matchesDateRange('2026-12-28', day, day)).toBe(false);
    expect(matchesDateRange('2026-12-28', prev, day)).toBe(true);
  });
});

describe('HTML stripping, entity decoding, and word counting', () => {
  it('returns 0 words for empty paragraphs and whitespace', () => {
    expect(countWords('')).toBe(0);
    expect(countWords('<p></p>')).toBe(0);
    expect(countWords('<p>   &nbsp;  </p>')).toBe(0);
  });

  it('decodes HTML entities and counts real words accurately', () => {
    expect(stripHtmlAndDecode('<p>Calm &amp; clear</p><p>day</p>')).toBe('Calm & clear day');
    expect(countWords('<p>Calm &amp; clear</p><p>day</p>')).toBe(4);
  });
});

describe('search query matching', () => {
  const entry = makeEntry({
    title: 'Quiet morning walk',
    content: '<p>Felt bravo energy &amp; gratitude along the coastal trail.</p>',
    tags: ['mindfulness', 'gratitude'],
  });

  it('rejects scattered letter matches like "brv" for "bravo"', () => {
    expect(matchesSearchQuery(entry, 'brv')).toBe(false);
    expect(matchesSearchQuery(entry, 'bravo')).toBe(true);
  });

  it('matches decoded entities like "&" and supports exact phrase, exclusions, and tags', () => {
    expect(matchesSearchQuery(entry, '&')).toBe(true);
    expect(matchesSearchQuery(entry, '"coastal trail" #gratitude')).toBe(true);
    expect(matchesSearchQuery(entry, 'morning -work')).toBe(true);
    expect(matchesSearchQuery(entry, 'morning -walk')).toBe(false);
    expect(matchesSearchQuery(entry, '-#mindfulness')).toBe(false);
  });
});

describe('data safety helpers', () => {
  it('backs up corrupt JSON arrays instead of silently discarding them', () => {
    const store = new Map<string, string>([['zenjournal_entries', '{corrupt json']]);
    const fakeStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    };
    const result = loadArrayWithBackup<JournalEntry>(fakeStorage, 'zenjournal_entries');
    expect(result.corrupted).toBe(true);
    expect(result.items).toEqual([]);
    const backupKey = Array.from(store.keys()).find((k) =>
      k.startsWith('zenjournal_entries_corrupt_backup_')
    );
    expect(backupKey).toBeDefined();
    expect(store.get(backupKey!)).toBe('{corrupt json');
  });

  it('forces a history snapshot before restore even within 60 seconds', () => {
    const entry = makeEntry({
      content: '<p>Current draft</p>',
      history: [
        {
          timestamp: '2026-12-29T12:00:00.000Z',
          content: '<p>Older version</p>',
          title: 'Old',
        },
      ],
    });
    const snapped = createHistorySnapshot(entry, '2026-12-29T12:00:10.000Z', true);
    expect(snapped.history).toHaveLength(2);
    expect(snapped.history![0].content).toBe('<p>Current draft</p>');
  });

  it('validates safe link and image URLs', () => {
    expect(isSafeUrl('https://example.com')).toBe(true);
    expect(isSafeUrl('mailto:test@example.com')).toBe(true);
    expect(isSafeUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeUrl('data:text/html,<script>alert(1)</script>', true)).toBe(false);
    expect(isSafeUrl('data:image/png;base64,abc123', true)).toBe(true);
  });

  it('converts chat threads and vision cards into escaped journal entries', () => {
    const chatEntry = convertChatToEntry(
      [
        { id: '1', role: 'user', content: 'Felt <calm> today\nSecond line', timestamp: '2026-12-29T10:00:00.000Z' },
        { id: '2', role: 'assistant', content: 'Glad to hear it.', timestamp: '2026-12-29T10:01:00.000Z' },
      ],
      { relatedEntryTitle: 'Morning Walk' }
    );
    expect(chatEntry.content).toContain('&lt;calm&gt;');
    expect(chatEntry.content).toContain('<br/>');
    expect(chatEntry.tags).toContain('companion');

    const cardEntry = convertVisionCardToEntry(
      {
        id: 'c1',
        type: 'goal',
        category: 'Health',
        title: 'Run a 10K',
        body: 'Build a steady habit',
        targetQuarter: 'Q2',
        milestones: [{ id: 'm1', label: 'Run 5K', done: true }],
        createdAt: '2026-12-29T00:00:00.000Z',
      },
      2027
    );
    expect(cardEntry.title).toContain('Run a 10K');
    expect(cardEntry.content).toContain('[x] Run 5K');
    expect(cardEntry.tags).toContain('2027');
  });
});
