import { describe, expect, it } from 'vitest';
import { bestMatch } from '../src/import/lrclib.ts';

const sheet = ['un deux trois', 'quatre cinq six'];

describe('bestMatch', () => {
  it('picks the lyrics closest to the sheet', () => {
    const half = '[00:01.00] un deux trois\n[00:02.00] rien à voir';
    const full = '[00:01.00] un deux trois\n[00:02.00] quatre cinq six';
    expect(bestMatch([half, full], sheet)).toBe(full);
  });
  it('rejects unrelated lyrics', () =>
    expect(bestMatch(['[00:01.00] autre chose'], sheet)).toBe(''));
});
