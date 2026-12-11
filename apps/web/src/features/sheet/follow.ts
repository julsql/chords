/** Scroll position that keeps the line being played at 40 % of the screen. */
export function followPosition(
  progress: number,
  sheetTop: number,
  sheetHeight: number,
  viewport: number,
): number {
  return Math.max(0, sheetTop + progress * sheetHeight - 0.4 * viewport);
}
