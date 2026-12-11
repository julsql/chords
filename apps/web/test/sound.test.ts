import { describe, expect, it } from 'vitest';
import { frequency, pluck } from '../src/features/sheet/sound.ts';
import { findShapes } from '../src/features/sheet/shapes.ts';

describe('frequency', () => {
  it('follows equal temperament', () => {
    expect(frequency(69)).toBe(440);
    expect(frequency(57)).toBe(220);
  });
});

describe('pluck', () => {
  it('stays in range and fades out', () => {
    const samples = pluck(220, 8000, 1);
    const loudness = (part: Float32Array) => part.reduce((sum, v) => sum + Math.abs(v), 0);
    expect(samples).toHaveLength(8000);
    expect(samples.every((v) => Math.abs(v) <= 1)).toBe(true);
    expect(loudness(samples.slice(-800))).toBeLessThan(loudness(samples.slice(0, 800)) / 2);
  });
});

describe('chord notes', () => {
  it('lists the sounding notes of an open C', () => {
    expect(findShapes('C')[0]!.midi).toEqual([48, 52, 55, 60, 64]);
  });
});
