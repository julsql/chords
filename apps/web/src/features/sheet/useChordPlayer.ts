import { useEffect, useState, type RefObject } from 'react';
import { documentTop, scrollToLine } from './follow.ts';
import { findShapes } from './shapes.ts';
import { playNotes, stopNotes } from './sound.ts';

/** Strums the chords of the sheet one after the other, every `seconds`. */
export function useChordPlayer(
  sheet: RefObject<HTMLElement | null>,
  capo: number,
  seconds: number,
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
    if (shape)
      playNotes(
        shape.midi.map((note) => note + capo),
        0.03,
      );
    const timer = setTimeout(() => setPosition(index + 1), seconds * 1000);
    return () => {
      clearTimeout(timer);
      chord.classList.remove('sounding');
    };
  }, [playing, position, seconds, capo, sheet]);

  useEffect(() => stopNotes, []);
  return [playing, toggle] as const;
}
