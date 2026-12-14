/** Song model and the sync contract shared by the web app and the API. */
import { z } from 'zod';

export const songSchema = z.object({
  id: z.string().min(1).max(64),
  title: z.string().max(300),
  artist: z.string().max(300),
  kind: z.enum(['chords', 'tab']),
  content: z.string().max(500_000),
  transpose: z.number().int().min(-11).max(11),
  capo: z.number().int().min(0).max(11),
  /** Capo the chords of the sheet were written for: they are shapes sounding that much higher. */
  sheetCapo: z.number().int().min(0).max(11).optional(),
  youtubeId: z.string().max(20).optional(),
  /** Page the sheet comes from, or will be imported from. Rendered as a link. */
  sourceUrl: z.string().max(500).startsWith('https://').optional(),
  syncedLyrics: z.string().max(100_000).optional(),
  /** Seconds to add to the video time to get the time in the synced lyrics. */
  syncOffset: z.number().min(-3600).max(3600).optional(),
  /** Own progress: 0 to learn, 1 in progress, 2 mastered. Unset means to learn. */
  mastery: z.number().int().min(0).max(2).optional(),
  /** Own rating of how hard it is to play: 1 easy to 3 hard. */
  difficulty: z.number().int().min(1).max(3).optional(),
  tags: z.array(z.string().max(50)).max(50),
  updatedAt: z.number().int().nonnegative(),
  /** Tombstone: deleted songs are kept so the deletion can be synced. */
  deletedAt: z.number().int().nonnegative().optional(),
});

export type Song = z.infer<typeof songSchema>;

/**
 * Tuning of a song: `transpose` is the shift of the sounding key from the original recording,
 * `shift` the one to apply to the written chords to get the shapes to play with the capo.
 * Songs saved before `sheetCapo` existed had transpose = capo when imported from a sheet with a capo.
 */
export function tuningOf(song: Pick<Song, 'transpose' | 'capo' | 'sheetCapo'>) {
  const legacy = song.sheetCapo === undefined && song.capo > 0 && song.transpose === song.capo;
  const sheetCapo = legacy ? song.capo : (song.sheetCapo ?? 0);
  const transpose = legacy ? 0 : song.transpose;
  return { sheetCapo, transpose, shift: transpose + sheetCapo - song.capo };
}

export const syncRequestSchema = z.object({
  /** Server cursor returned by the previous sync, 0 the first time. */
  cursor: z.number().int().nonnegative(),
  changes: z.array(songSchema).max(5000),
});

export type SyncRequest = z.infer<typeof syncRequestSchema>;

export interface SyncResponse {
  cursor: number;
  songs: Song[];
}

/** Imported content the user reviews before saving it as a song. */
export interface Draft {
  title: string;
  artist: string;
  content: string;
  sourceUrl?: string;
}

/** Last write wins. */
export function isNewer(incoming: Song, existing: Song | undefined): boolean {
  return !existing || incoming.updatedAt > existing.updatedAt;
}
