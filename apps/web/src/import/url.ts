import type { Draft } from '@gratte/domain';
import { settings } from '../storage/songs.ts';

/** Asks the server to read a page: browsers cannot fetch another site themselves. */
export async function importUrl(url: string): Promise<Draft> {
  if (!settings.token) throw new Error('Renseigne d’abord le token dans Réglages.');
  const response = await fetch('/api/import', {
    method: 'POST',
    headers: { authorization: `Bearer ${settings.token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ url }),
  }).catch(() => {
    throw new Error('Serveur injoignable.');
  });
  if (response.status === 401) throw new Error('Token refusé.');
  const body = (await response.json()) as Draft & { error?: string };
  if (!response.ok) throw new Error(body.error ?? 'Import impossible.');
  return body;
}
