import { describe, expect, it, vi } from 'vitest';
import { importFromUrl } from '../src/import.ts';

const URL_OK = 'https://www.boiteachansons.net/partitions/artiste/chanson';
const page = (body: string) =>
  `<html><head><title>Chanson - Artiste - Paroles</title></head><body>${body}</body></html>`;
const respond = (html: string, status = 200) =>
  vi.fn<typeof fetch>(async () => new Response(html, { status }));

describe('importFromUrl', () => {
  it('builds a draft from the sheet', async () => {
    const html = page(
      '<div id="divPartition"><div class="pL">Un <span class="a" data-aff="Em"></span>deux</div></div>',
    );
    expect(await importFromUrl(URL_OK, respond(html))).toEqual({
      title: 'Chanson',
      artist: 'Artiste',
      content: 'Un [Em]deux',
    });
  });

  it('reads the English address of a sheet as the French page', async () => {
    const fetcher = respond(page('<div id="divPartition"><div class="pL">la</div></div>'));
    await importFromUrl('https://www.boiteachansons.net/en/partitions/artiste/chanson', fetcher);
    expect(String(vi.mocked(fetcher).mock.calls[0])).toContain('.net/partitions/artiste/chanson');
  });

  it.each([
    'http://www.boiteachansons.net/partitions/a/b',
    'https://localhost/partitions/a/b',
    'https://boiteachansons.net.example.org/partitions/a/b',
    'https://www.boiteachansons.net:8080/partitions/a/b',
    'https://www.boiteachansons.net/gestion/x',
    'pas une url',
  ])('never fetches %s', async (url) => {
    const fetcher = respond('');
    await expect(importFromUrl(url, fetcher)).rejects.toMatchObject({ status: 400 });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('reports a refusal by the site', async () => {
    await expect(importFromUrl(URL_OK, respond('', 403))).rejects.toMatchObject({ status: 502 });
  });

  it('reports a page without a sheet', async () => {
    await expect(importFromUrl(URL_OK, respond(page('')))).rejects.toMatchObject({ status: 422 });
  });
});
