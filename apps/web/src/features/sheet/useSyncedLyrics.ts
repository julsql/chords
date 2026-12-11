import { useEffect, useMemo, useState } from 'react';
import { alignLyrics, parseChordPro, parseLrc, type Song } from '@gratte/domain';
import { findSyncedLyrics } from '../../import/lrclib.ts';
import { patchSong } from '../../storage/songs.ts';

const lyricLines = (content: string) =>
  parseChordPro(content).flatMap((line) =>
    line.type === 'lyrics' ? [line.segments.map((s) => s.text).join('')] : [],
  );

/** Looks up synced lyrics once a song has a video, and aligns them with its sheet. */
export function useSyncedLyrics(song: Song) {
  const [failed, setFailed] = useState(false);
  const missing = song.youtubeId !== undefined && song.syncedLyrics === undefined;

  useEffect(() => {
    if (!missing) return;
    setFailed(false);
    findSyncedLyrics(song.title, song.artist, lyricLines(song.content)).then(
      (syncedLyrics) => patchSong(song.id, { syncedLyrics }),
      () => setFailed(true),
    );
  }, [missing, song.id, song.title, song.artist, song.content]);

  const { start, anchors } = useMemo(() => {
    const timed = parseLrc(song.syncedLyrics ?? '');
    return { start: timed[0]?.time, anchors: alignLyrics(timed, lyricLines(song.content)) };
  }, [song.syncedLyrics, song.content]);

  const status = failed
    ? 'Paroles synchronisées injoignables : défilement proportionnel.'
    : missing
      ? 'Recherche des paroles synchronisées…'
      : anchors.length
        ? 'Calé sur les paroles.'
        : 'Pas de paroles synchronisées : défilement proportionnel.';

  return { anchors, start, status };
}
