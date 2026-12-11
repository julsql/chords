export interface Draft {
  title: string;
  artist: string;
  content: string;
}

/** Reads the payload put in the URL fragment by the bookmarklet. Untrusted input. */
export function parseDraft(encoded: string): Draft | undefined {
  try {
    const data: unknown = JSON.parse(decodeURIComponent(encoded));
    const { title, artist, text } = data as Record<string, unknown>;
    if (typeof text !== 'string' || !text.trim()) return undefined;
    return {
      title: typeof title === 'string' ? title.slice(0, 300) : '',
      artist: typeof artist === 'string' ? artist.slice(0, 300) : '',
      content: text.slice(0, 500_000),
    };
  } catch {
    return undefined;
  }
}
