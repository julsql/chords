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
