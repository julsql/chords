import { describe, expect, it } from 'vitest';
import { followPosition } from '../src/features/sheet/follow.ts';

describe('followPosition', () => {
  it('waits at the top while the played line is still high on screen', () => {
    expect(followPosition(0.1, 200, 1000, 800)).toBe(0);
  });
  it('moves proportionally to the video', () => {
    expect(followPosition(0.5, 200, 2000, 800)).toBe(880);
    expect(followPosition(1, 200, 2000, 800)).toBe(1880);
  });
});
