import { describe, it, expect } from 'vitest';
import {
  sanitizeImportedHtml,
  parseMarkdownEntry,
  parseZenJournalJson,
} from '../src/utils/importers';
import { isEncryptedVaultPayload } from '../src/utils/crypto';
import { analyzeLocalSentiment } from '../src/utils/sentiment';
import { toLocalDateKey } from '../src/utils/journal';

describe('imported HTML sanitization and parsing', () => {
  it('strips script tags, event handlers, and unsafe URLs', () => {
    const dirty =
      '<p onclick="evil()">Hello</p><script>alert(1)</script><a href="javascript:alert(2)">bad</a><img src="data:text/html;base64,PHNjcmlwdD4=" /><a href="https://example.com">good</a>';
    const clean = sanitizeImportedHtml(dirty);
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('onclick=');
    expect(clean).not.toContain('javascript:');
    expect(clean).not.toContain('data:text/html');
    expect(clean).toContain('href="https://example.com"');
    expect(clean).toContain('<p>Hello</p>');
  });

  it('parses markdown frontmatter YYYY-MM-DD dates in local time', () => {
    const md = `---\ntitle: Winter Walk\ndate: 2026-12-29\ntags: [calm, outdoors]\n---\n\nFelt peaceful by the water.`;
    const entry = parseMarkdownEntry('winter.md', md);
    expect(entry.title).toBe('Winter Walk');
    expect(toLocalDateKey(entry.journaledAt)).toBe('2026-12-29');
    expect(entry.tags).toEqual(['calm', 'outdoors']);
    expect(entry.content).toContain('<p>Felt peaceful by the water.</p>');
  });

  it('sanitizes HTML content inside imported ZenJournal JSON backups', () => {
    const json = JSON.stringify([
      {
        id: 'imp-1',
        title: 'Imported',
        content: '<p onerror="x()">Note</p><iframe src="https://evil.test"></iframe>',
        tags: ['#Journal'],
        journaledAt: '2026-12-28',
      },
    ]);
    const { entries, format } = parseZenJournalJson(json);
    expect(format).toBe('ZenJournal JSON');
    expect(entries).toHaveLength(1);
    expect(entries[0].content).not.toContain('<iframe');
    expect(entries[0].content).not.toContain('onerror=');
    expect(entries[0].tags).toEqual(['journal']);
  });
});

describe('vault payload validation', () => {
  const basePayload = {
    version: 1,
    format: 'zenjournal-encrypted-vault',
    algorithm: 'AES-GCM',
    kdf: 'PBKDF2-SHA256',
    iterations: 210_000,
    salt: 'AAAA',
    iv: 'BBBB',
    ciphertext: 'CCCC',
    createdAt: '2026-12-29T00:00:00.000Z',
  };

  it('accepts valid PBKDF2 iteration counts', () => {
    expect(isEncryptedVaultPayload(basePayload)).toBe(true);
  });

  it('rejects out-of-range PBKDF2 iteration counts', () => {
    expect(isEncryptedVaultPayload({ ...basePayload, iterations: 50_000 })).toBe(false);
    expect(isEncryptedVaultPayload({ ...basePayload, iterations: 5_000_000 })).toBe(false);
  });
});

describe('local sentiment decoding', () => {
  it('decodes HTML entities before scoring sentiment', () => {
    const result = analyzeLocalSentiment('<p>Grateful &amp; calm&nbsp;today, feeling peaceful.</p>');
    expect(result.label).toBe('Positive');
    expect(result.positiveHits).toBeGreaterThanOrEqual(3);
  });
});
