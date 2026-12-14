import { describe, expect, it } from 'vitest';
import { count } from '../src/features/library/Library.tsx';

describe('count', () => {
  it('agrees with the number of songs', () => {
    expect([0, 1, 2].map((n) => count(Array(n)))).toEqual(['0 morceau', '1 morceau', '2 morceaux']);
  });
});
