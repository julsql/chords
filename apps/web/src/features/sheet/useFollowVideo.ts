import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { currentLine, linePosition, type Anchor } from '@gratte/domain';
import { followPosition } from './follow.ts';

interface Options {
  active: boolean;
  sheet: RefObject<HTMLElement | null>;
  /** Empty when there are no synced lyrics: scrolling is then proportional to the video. */
  anchors: Anchor[];
  offset: number;
  /** Changes when the user jumps in the song: the next position is applied as is. */
  session: number;
}

/** Document position of the point being played. */
function playedPoint(sheet: HTMLElement, anchors: Anchor[], time: number, progress: number) {
  const top = (element: Element) => element.getBoundingClientRect().top + window.scrollY;
  const lines = sheet.querySelectorAll('.line');
  sheet.querySelector('.current')?.classList.remove('current');
  if (!anchors.length) return top(sheet) + progress * sheet.getBoundingClientRect().height;

  const sung = currentLine(anchors, time);
  if (sung !== undefined) lines[sung]?.classList.add('current');
  const position = linePosition(anchors, time);
  const index = Math.floor(position);
  const line = lines[index];
  if (!line) return top(sheet);
  const next = lines[index + 1] ?? line;
  return top(line) + (position - index) * (top(next) - top(line));
}

/**
 * Scrolls the sheet along with the video. After the first jump only the movement is applied,
 * so a manual scroll shifts the sheet for the rest of the song.
 */
export function useFollowVideo({ active, sheet, anchors, offset, session }: Options) {
  const previous = useRef<number>(undefined);
  const pending = useRef(0);
  useEffect(() => {
    previous.current = undefined;
    pending.current = 0;
  }, [active, anchors, offset, session]);

  return useCallback(
    (time: number, progress: number) => {
      if (!active || !sheet.current) return;
      const point = playedPoint(sheet.current, anchors, time + offset, progress);
      const position = followPosition(point, window.innerHeight);
      if (previous.current === undefined) window.scrollTo(0, position);
      else {
        pending.current += position - previous.current;
        const pixels = Math.trunc(pending.current);
        if (pixels) window.scrollBy(0, pixels);
        pending.current -= pixels;
      }
      previous.current = position;
    },
    [active, sheet, anchors, offset],
  );
}
