/** Scroll position that keeps the point being played at 40 % of the screen. */
export function followPosition(point: number, viewport: number): number {
  return Math.max(0, point - 0.4 * viewport);
}

export const documentTop = (element: Element) =>
  element.getBoundingClientRect().top + window.scrollY;

/** Glides to a line of the sheet; the page stays still until the next one. */
export function scrollToLine(line: Element) {
  window.scrollTo({
    top: followPosition(documentTop(line), window.innerHeight),
    behavior: 'smooth',
  });
}
