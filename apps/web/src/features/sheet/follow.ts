/** Scroll position that keeps the point being played at 40 % of the screen. */
export function followPosition(point: number, viewport: number): number {
  return Math.max(0, point - 0.4 * viewport);
}

export const documentTop = (element: Element) =>
  element.getBoundingClientRect().top + window.scrollY;

const DURATION = 1000;

/** Slow start and slow end, from 0 to 1. */
export const ease = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;

let frame = 0;

/** Glides to a line of the sheet; the page stays still until the next one. */
export function scrollToLine(line: Element) {
  cancelAnimationFrame(frame);
  const from = window.scrollY;
  const limit = document.documentElement.scrollHeight - window.innerHeight;
  const to = Math.min(limit, followPosition(documentTop(line), window.innerHeight));
  const start = performance.now();
  // Scrolling by hand takes over from the animation.
  const stop = () => cancelAnimationFrame(frame);
  window.addEventListener('wheel', stop, { once: true, passive: true });
  window.addEventListener('touchstart', stop, { once: true, passive: true });

  frame = requestAnimationFrame(function step(now) {
    const t = Math.min(1, Math.max(0, (now - start) / DURATION));
    window.scrollTo(0, from + (to - from) * ease(t));
    if (t < 1) frame = requestAnimationFrame(step);
  });
}
