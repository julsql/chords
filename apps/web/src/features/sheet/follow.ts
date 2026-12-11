/** Scroll position that keeps the point being played at 40 % of the screen. */
export function followPosition(point: number, viewport: number): number {
  return Math.max(0, point - 0.4 * viewport);
}
