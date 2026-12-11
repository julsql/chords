import { describe, expect, it } from 'vitest';
import { ease, followPosition } from '../src/features/sheet/follow.ts';

describe('followPosition', () => {
  it('waits at the top while the played line is still high on screen', () => {
    expect(followPosition(300, 800)).toBe(0);
  });
  it('then keeps it at 40 % of the screen', () => expect(followPosition(1200, 800)).toBe(880));
});

describe('ease', () => {
  it('starts and ends gently', () => {
    expect(ease(0)).toBe(0);
    expect(ease(1)).toBe(1);
    expect(ease(0.1)).toBeLessThan(0.05);
  });
});
