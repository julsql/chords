import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { currentLine, type Anchor } from '@gratte/domain';
import { scrollToLine } from './follow.ts';

interface Options {
  active: boolean;
  sheet: RefObject<HTMLElement | null>;
  /** Empty when there are no synced lyrics: lines are then spread evenly over the video. */
  anchors: Anchor[];
  offset: number;
  /** Changes when the user jumps in the song, to scroll again even on the same line. */
  session: number;
}

/** Moves the sheet line by line along with the video. */
export function useFollowVideo({ active, sheet, anchors, offset, session }: Options) {
  const shown = useRef<number>(undefined);
  useEffect(() => {
    shown.current = undefined;
  }, [active, anchors, offset, session]);

  return useCallback(
    (time: number, progress: number) => {
      if (!active || !sheet.current) return;
      const lines = sheet.current.querySelectorAll('.line');
      const index = anchors.length
        ? currentLine(anchors, time + offset)
        : Math.min(lines.length - 1, Math.floor(progress * lines.length));
      if (index === shown.current) return;
      shown.current = index;

      sheet.current.querySelector('.current')?.classList.remove('current');
      const line = index === undefined ? undefined : lines[index];
      if (!line) return;
      // Without synced lyrics the line is a guess: scroll to it but do not point at it.
      if (anchors.length) line.classList.add('current');
      scrollToLine(line);
    },
    [active, sheet, anchors, offset],
  );
}
