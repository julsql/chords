import { describe, expect, it } from 'vitest';
import { tuningOf } from '../src/song.ts';

describe('tuningOf', () => {
  it('keeps the original key at 0 for a sheet written with a capo', () => {
    expect(tuningOf({ capo: 6, sheetCapo: 6, transpose: 0 })).toEqual({
      sheetCapo: 6,
      transpose: 0,
      shift: 0,
    });
  });
  it('shifts the shapes when the capo changes', () => {
    expect(tuningOf({ capo: 4, sheetCapo: 6, transpose: 0 }).shift).toBe(2);
  });
  it('adds the transposition to the shapes', () => {
    expect(tuningOf({ capo: 6, sheetCapo: 6, transpose: 2 }).shift).toBe(2);
  });
  it('reads a song saved with transpose = capo as not transposed', () => {
    expect(tuningOf({ capo: 6, transpose: 6 })).toEqual({ sheetCapo: 6, transpose: 0, shift: 0 });
  });
  it('leaves a song without sheet capo untouched', () => {
    expect(tuningOf({ capo: 6, transpose: 0 })).toEqual({ sheetCapo: 0, transpose: 0, shift: -6 });
  });
});
