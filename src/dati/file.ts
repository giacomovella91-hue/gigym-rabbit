// Export e import dal lato browser: condivisione su iPhone, download altrove.
import { leggi, nomeFileExport, serializza } from './scambio';
import type { EsitoValidazione } from './schema';
import type { Dati } from './tipi';

export type EsitoExport = 'condiviso' | 'scaricato' | 'annullato';

/** Da chiamare direttamente nel gestore del tocco: share() vuole un gesto dell'utente. */
export async function esporta(dati: Dati, oggi: string): Promise<EsitoExport> {
  const nome = nomeFileExport(oggi);
  const file = new File([serializza(dati)], nome, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'condiviso';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'annullato';
      // se la condivisione fallisce per altri motivi, si prova con il download
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return 'scaricato';
}

export async function leggiFile(file: File): Promise<EsitoValidazione> {
  if (file.size > 20 * 1024 * 1024) return { ok: false, errore: 'Il file è troppo grande' };
  return leggi(await file.text());
}
