import { useEffect, useMemo, useState } from 'react';
import { alignLyrics, parseChordPro, parseLrc, type Song } from '@gratte/domain';
import { findSyncedLyrics } from '../../import/lrclib.ts';
import { patchSong } from '../../storage/songs.ts';

const lyricLines = (content: string) =>
  parseChordPro(content).flatMap((line) =>
    line.type === 'lyrics' ? [line.segments.map((s) => s.text).join('')] : [],
  );

/** Looks up synced lyrics once a song has a video, and aligns them with its sheet. */
export function useSyncedLyrics(song: Song, videoDuration: number) {
  const [failed, setFailed] = useState(false);
  const missing = song.youtubeId !== undefined && song.syncedLyrics === undefined;

  useEffect(() => {
    if (!missing || !videoDuration) return;
    setFailed(false);
    findSyncedLyrics(song.title, song.artist, lyricLines(song.content), videoDuration).then(
      (syncedLyrics) => patchSong(song.id, { syncedLyrics }),
      () => setFailed(true),
    );
  }, [missing, videoDuration, song.id, song.title, song.artist, song.content]);

  const anchors = useMemo(
    () => alignLyrics(parseLrc(song.syncedLyrics ?? ''), lyricLines(song.content)),
    [song.syncedLyrics, song.content],
  );

  const status = failed
    ? 'Paroles synchronisées injoignables : défilement proportionnel.'
    : missing
      ? 'Recherche des paroles synchronisées…'
      : anchors.length
        ? 'Décalé ? Touche la ligne au moment où elle est chantée.'
        : 'Pas de paroles synchronisées : défilement proportionnel.';

  return { anchors, status };
}
