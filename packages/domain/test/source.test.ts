import { describe, expect, it } from 'vitest';
import { isSameSheet } from '../src/source.ts';

const UG = 'https://tabs.ultimate-guitar.com/tab/';

describe('isSameSheet', () => {
  it('matches both address forms of Ultimate Guitar', () => {
    expect(isSameSheet(`${UG}123`, `${UG}artiste/titre-chords-123?x=1`)).toBe(true);
    expect(isSameSheet(`${UG}123`, `${UG}1234`)).toBe(false);
  });
  it('ignores language and trailing slash', () => {
    const page = 'https://www.boiteachansons.net/partitions/a/b';
    expect(isSameSheet(page, 'https://www.boiteachansons.net/en/partitions/a/b/')).toBe(true);
  });
  it('rejects an invalid address', () => expect(isSameSheet('x', 'x')).toBe(false));
});
