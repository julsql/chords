import { alignLyrics, parseLrc } from '@gratte/domain';

/**
 * Synced lyrics from lrclib.net that best match the sheet, or '' if none does.
 * Throws when the service cannot be reached.
 */
export async function findSyncedLyrics(
  title: string,
  artist: string,
  sheet: string[],
): Promise<string> {
  const query = new URLSearchParams({ track_name: title, artist_name: artist });
  const response = await fetch(`https://lrclib.net/api/search?${query}`);
  if (!response.ok) throw new Error(`lrclib ${response.status}`);
  const results = (await response.json()) as { syncedLyrics?: string | null }[];
  return bestMatch(
    results.flatMap((r) => r.syncedLyrics ?? []),
    sheet,
  );
}

/** At least a third of the sung lines must be found on the sheet to be of any use. */
export function bestMatch(candidates: string[], sheet: string[]): string {
  let best = { lyrics: '', score: 1 / 3 };
  for (const lyrics of candidates) {
    const timed = parseLrc(lyrics);
    const score = timed.length ? alignLyrics(timed, sheet).length / timed.length : 0;
    if (score > best.score) best = { lyrics, score };
  }
  return best.lyrics;
}
