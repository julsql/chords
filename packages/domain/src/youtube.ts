const HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com'];

/** Video id of a YouTube address (watch, youtu.be, shorts, embed), if any. */
export function parseYoutubeId(address: string): string | undefined {
  const url = URL.parse(address.trim());
  if (!url) return undefined;
  let id: string | null | undefined;
  if (url.hostname === 'youtu.be') id = url.pathname.slice(1);
  else if (HOSTS.includes(url.hostname)) {
    id = url.searchParams.get('v') ?? /^\/(?:shorts|embed|live)\/([^/]+)/.exec(url.pathname)?.[1];
  }
  return id && /^[\w-]{11}$/.test(id) ? id : undefined;
}
