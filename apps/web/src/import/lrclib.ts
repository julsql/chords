import { alignLyrics, parseLrc } from '@gratte/domain';

export interface Candidate {
  syncedLyrics?: string | null;
  duration?: number;
}

/**
 * Synced lyrics from lrclib.net that best fit the sheet and the video, or '' if none does.
 * Throws when the service cannot be reached.
 */
export async function findSyncedLyrics(
  title: string,
  artist: string,
  sheet: string[],
  videoDuration: number,
): Promise<string> {
  const query = new URLSearchParams({ track_name: title, artist_name: artist });
  const response = await fetch(`https://lrclib.net/api/search?${query}`);
  if (!response.ok) throw new Error(`lrclib ${response.status}`);
  return bestMatch((await response.json()) as Candidate[], sheet, videoDuration);
}

/**
 * At least a third of the sung lines must be found on the sheet to be of any use. Among the
 * versions matching about as well, the one as long as the video has the best chance to be in time.
 */
export function bestMatch(candidates: Candidate[], sheet: string[], videoDuration: number): string {
  const scored = candidates.flatMap(({ syncedLyrics, duration = 0 }) => {
    const timed = parseLrc(syncedLyrics ?? '');
    if (!timed.length) return [];
    const found = new Set(alignLyrics(timed, sheet).map((anchor) => anchor.line)).size;
    const score = Math.min(1, found / timed.length);
    const gap = Math.abs(duration - videoDuration);
    return score > 1 / 3 ? [{ lyrics: syncedLyrics!, score, gap }] : [];
  });
  const top = Math.max(...scored.map((c) => c.score));
  return scored.filter((c) => c.score >= top - 0.1).sort((a, b) => a.gap - b.gap)[0]?.lyrics ?? '';
}
