// Salvataggio in IndexedDB: un solo documento Dati.
import { get, set } from 'idb-keyval';
import { valida } from './schema';
import type { Dati } from './tipi';

const CHIAVE = 'gigym-rabbit:dati';

export type Caricamento =
  | { esito: 'vuoto' }
  | { esito: 'ok'; dati: Dati }
  | { esito: 'errore'; messaggio: string };

export async function carica(): Promise<Caricamento> {
  const x = await get(CHIAVE);
  if (x === undefined) return { esito: 'vuoto' };
  const r = valida(x);
  return r.ok ? { esito: 'ok', dati: r.dati } : { esito: 'errore', messaggio: r.errore };
}

export async function salva(dati: Dati): Promise<void> {
  await set(CHIAVE, dati);
}

/** Chiede al browser di non cancellare i dati quando manca spazio. */
export async function chiediPersistenza(): Promise<boolean> {
  try {
    if (await navigator.storage?.persisted?.()) return true;
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
