import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { followPosition } from './follow.ts';

/**
 * Scrolls the sheet along with the video. After the first jump only the movement is applied,
 * so a manual scroll (long intro, repeated chorus…) shifts the sheet for the rest of the song.
 */
export function useFollowVideo(active: boolean, sheet: RefObject<HTMLElement | null>) {
  const previous = useRef<number>(undefined);
  const pending = useRef(0);
  useEffect(() => {
    previous.current = undefined;
    pending.current = 0;
  }, [active]);

  return useCallback(
    (progress: number) => {
      if (!active || !sheet.current) return;
      const box = sheet.current.getBoundingClientRect();
      const top = box.top + window.scrollY;
      const position = followPosition(progress, top, box.height, window.innerHeight);
      if (previous.current === undefined) window.scrollTo({ top: position, behavior: 'smooth' });
      else {
        pending.current += position - previous.current;
        const pixels = Math.trunc(pending.current);
        if (pixels) window.scrollBy(0, pixels);
        pending.current -= pixels;
      }
      previous.current = position;
    },
    [active, sheet],
  );
}
