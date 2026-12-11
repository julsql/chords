import { describe, expect, it } from 'vitest';
import { findShapes } from '../src/features/sheet/shapes.ts';
import { bookmarklet } from '../src/import/bookmarklet.ts';
import { parseDraft } from '../src/import/draft.ts';

describe('findShapes', () => {
  it.each(['C', 'Am', 'F#m7', 'Bbmaj7', 'D/F#', 'Dsus', 'Solm'])('finds %s', (chord) =>
    expect(findShapes(chord).length).toBeGreaterThan(0),
  );
  it('returns nothing for a non-chord', () => expect(findShapes('N.C.')).toEqual([]));
});

describe('parseDraft', () => {
  it('reads a bookmarklet payload', () => {
    const payload = encodeURIComponent(JSON.stringify({ title: 'T', text: 'C\nla' }));
    expect(parseDraft(payload)).toEqual({ title: 'T', artist: '', content: 'C\nla' });
  });
  it('keeps the page address only when it is https', () => {
    const read = (url: string) =>
      parseDraft(encodeURIComponent(JSON.stringify({ text: 'C', url })))?.sourceUrl;
    expect(read('https://example.org/a')).toBe('https://example.org/a');
    expect(read('javascript:alert(1)')).toBeUndefined();
  });
  it.each(['%', 'null', encodeURIComponent('{"text":3}')])('ignores %s', (payload) =>
    expect(parseDraft(payload)).toBeUndefined(),
  );
});

describe('bookmarklet', () => {
  it('is valid JavaScript once decoded', () => {
    const code = bookmarklet('https://example.org/');
    expect(code).toMatch(/^javascript:\S+$/);
    expect(() => new Function(decodeURIComponent(code.slice('javascript:'.length)))).not.toThrow();
  });
});
