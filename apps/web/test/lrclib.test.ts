import { describe, expect, it } from 'vitest';
import { bestMatch } from '../src/import/lrclib.ts';

const sheet = ['un deux trois', 'quatre cinq six'];
const version = (start: number, duration: number) => ({
  syncedLyrics: `[00:${start}.00] un deux trois\n[00:30.00] quatre cinq six`,
  duration,
});

describe('bestMatch', () => {
  it('prefers the version as long as the video', () => {
    const versions = [version(10, 230), version(18, 250)];
    expect(bestMatch(versions, sheet, 252)).toBe(versions[1]!.syncedLyrics);
    expect(bestMatch(versions, sheet, 229)).toBe(versions[0]!.syncedLyrics);
  });
  it('prefers matching lyrics over a closer duration', () => {
    const half = {
      syncedLyrics: '[00:01.00] un deux trois\n[00:02.00] rien à voir',
      duration: 200,
    };
    expect(bestMatch([half, version(10, 300)], sheet, 200)).toBe(version(10, 300).syncedLyrics);
  });
  it('rejects unrelated lyrics', () => {
    expect(bestMatch([{ syncedLyrics: '[00:01.00] autre chose' }], sheet, 100)).toBe('');
  });
});
