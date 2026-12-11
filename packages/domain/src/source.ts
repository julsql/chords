/**
 * Identifies a sheet page whatever the form of its address: Ultimate Guitar uses
 * both /tab/123 and /tab/artist/title-chords-123.
 */
function pageKey(address: string): string | undefined {
  const url = URL.parse(address);
  if (!url) return undefined;
  const host = url.hostname.replace(/^(www|tabs)\./, '');
  const path = url.pathname.replace(/\/+$/, '').replace(/^\/(en|fr)\//, '/');
  const id = host === 'ultimate-guitar.com' ? /\d+$/.exec(path)?.[0] : undefined;
  return `${host}${id ?? path}`;
}

export function isSameSheet(a: string, b: string): boolean {
  const key = pageKey(a);
  return key !== undefined && key === pageKey(b);
}

const key = (title: string) =>
  title
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');

export function isSameTitle(a: string, b: string): boolean {
  return key(a) !== '' && key(a) === key(b);
}

/** Splits the page title of a chord site, e.g. "ROME CHORDS by Solann @ Ultimate-Guitar.Com". */
export function parsePageTitle(page: string): { title: string; artist: string } | undefined {
  const match = /^(.+?)\s+(?:chords|tabs?)(?:\s*\(ver \d+\))?\s+by\s+(.+?)\s*(?:@|\||$)/i.exec(
    page,
  );
  return match ? { title: match[1]!, artist: match[2]! } : undefined;
}
