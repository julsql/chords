import { useEffect, useState, type RefObject } from 'react';
import { documentTop, scrollToLine } from './follow.ts';
import { findShapes } from './shapes.ts';
import { playNotes, stopNotes } from './sound.ts';

interface Tempo {
  /** Beats per minute. */
  bpm: number;
  /** Strums on each chord before moving to the next one. */
  beats: number;
}

/** Strums the chords of the sheet on the beat, one after the other. */
export function useChordPlayer(
  sheet: RefObject<HTMLElement | null>,
  capo: number,
  { bpm, beats }: Tempo,
) {
  const [playing, setPlaying] = useState(false);
  /** Position among the chords of the sheet, kept when only the pace changes. */
  const [position, setPosition] = useState<number>();

  const toggle = (value: boolean) => {
    setPosition(undefined);
    setPlaying(value);
    if (!value) stopNotes();
  };

  useEffect(() => {
    if (!playing || !sheet.current) return;
    const chords = Array.from(sheet.current.querySelectorAll<HTMLElement>('button.chord'));
    // Start at the reading height, or at the beginning from the top of the page.
    const mark = window.scrollY ? window.scrollY + 0.4 * window.innerHeight - 40 : 0;
    const start = Math.max(
      0,
      chords.findIndex((chord) => documentTop(chord) >= mark),
    );
    const index = position ?? start;
    const chord = chords[index];
    if (!chord) {
      setPlaying(false);
      return;
    }
    chord.classList.add('sounding');
    scrollToLine(chord.closest('.line') ?? chord);
    const shape = findShapes(chord.dataset.chord ?? '')[0];
    const strum = () =>
      shape &&
      playNotes(
        shape.midi.map((note) => note + capo),
        0.02,
      );
    strum();
    let played = 1;
    const timer = setInterval(() => {
      if (played++ < beats) strum();
      else setPosition(index + 1);
    }, 60_000 / bpm);
    return () => {
      clearInterval(timer);
      chord.classList.remove('sounding');
    };
  }, [playing, position, bpm, beats, capo, sheet]);

  useEffect(() => stopNotes, []);
  return [playing, toggle] as const;
}
