import { useEffect, useState, type RefObject } from 'react';
import { documentTop, scrollToLine } from './follow.ts';

/** Without a video: moves line by line, at an average of `speed` pixels per second. */
export function useAutoscroll(speed: number, sheet: RefObject<HTMLElement | null>) {
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing || !sheet.current) return;
    const lines = Array.from(sheet.current.querySelectorAll('.line, pre'));
    // Resume from the line currently at the reading height.
    const mark = window.scrollY ? window.scrollY + 0.4 * window.innerHeight - 2 : 0;
    let index = Math.max(
      0,
      lines.findIndex((line) => documentTop(line) >= mark),
    );
    let timer: ReturnType<typeof setTimeout>;

    const step = () => {
      const line = lines[index];
      const next = lines[index + 1];
      if (line) scrollToLine(line);
      if (!line || !next) return setPlaying(false);
      const pause = ((documentTop(next) - documentTop(line)) / speed) * 1000;
      timer = setTimeout(() => {
        index++;
        step();
      }, pause);
    };
    step();
    return () => clearTimeout(timer);
  }, [playing, speed, sheet]);
  return [playing, setPlaying] as const;
}
