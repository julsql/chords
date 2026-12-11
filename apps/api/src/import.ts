/** Fetches one page, at the user's request, and turns it into a song draft. */
import { parseHTML } from 'linkedom';
import { extractBoiteAChansons, type Draft } from '@gratte/domain';

/** Only known sites are fetched, so the server cannot be used to reach arbitrary addresses. */
const HOSTS = ['boiteachansons.net', 'www.boiteachansons.net'];
const MAX_SIZE = 2_000_000;

export class ImportError extends Error {
  status: 400 | 422 | 502;
  constructor(status: 400 | 422 | 502, message: string) {
    super(message);
    this.status = status;
  }
}

function checkUrl(value: string): URL {
  const url = URL.parse(value);
  // Language versions of a sheet are the same page: use the French one.
  if (url) url.pathname = url.pathname.replace(/^\/(en|fr)\/partitions\//, '/partitions/');
  const allowed =
    url?.protocol === 'https:' &&
    HOSTS.includes(url.hostname) &&
    !url.port &&
    url.pathname.startsWith('/partitions/');
  if (!allowed) {
    throw new ImportError(
      400,
      'Seules les partitions de boiteachansons.net sont prises en charge.',
    );
  }
  return url;
}

export async function importFromUrl(address: string, fetcher: typeof fetch): Promise<Draft> {
  const url = checkUrl(address.trim());
  let response: Response;
  try {
    response = await fetcher(url, {
      headers: { 'user-agent': 'Gratte/0.1 (personal songbook)' },
      redirect: 'error',
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new ImportError(502, 'Le site est injoignable.');
  }
  if (!response.ok) throw new ImportError(502, `Le site a refusé la page (${response.status}).`);
  const html = await response.text();
  if (html.length > MAX_SIZE) throw new ImportError(422, 'Page trop volumineuse.');

  const { document } = parseHTML(html);
  const sheet = document.querySelector('#divPartition');
  const content = sheet ? extractBoiteAChansons(sheet) : '';
  if (!content) throw new ImportError(422, 'Aucune partition trouvée sur cette page.');
  const [title = '', artist = ''] = document.title.split(' - ');
  return { title: title.trim(), artist: artist.trim(), content };
}
