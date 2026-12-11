import { useEffect, useState } from 'react';

/** Scrolls the page at `speed` pixels per second while playing. */
export function useAutoscroll(speed: number) {
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    let previous = performance.now();
    let pending = 0;
    let frame = requestAnimationFrame(function step(now) {
      pending += (speed * (now - previous)) / 1000;
      previous = now;
      const pixels = Math.floor(pending);
      if (pixels > 0) {
        window.scrollBy(0, pixels);
        pending -= pixels;
      }
      if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 1) setPlaying(false);
      else frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing, speed]);
  return [playing, setPlaying] as const;
}
