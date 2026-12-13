// L'ultima forma vista sulla Home, per spiegare cosa è cambiato da allora.
// Si salva a parte (localStorage), non fa parte dei dati né dell'export.
import { stato as statoConiglio } from '../coniglio/stati';
import { aggiungiGiorni } from '../util/giorni';
import { formaIntera } from '../util/testi';
import type { Sessione } from './tipi';

export interface Vista {
  data: string;
  forma: number;
  livello: number;
}

const CHIAVE = 'gigym-rabbit:ultima-vista';

export function leggiVista(): Vista | null {
  try {
    const x = JSON.parse(localStorage.getItem(CHIAVE) ?? 'null');
    return x && typeof x.forma === 'number' && typeof x.livello === 'number' && typeof x.data === 'string' ? x : null;
  } catch {
    return null;
  }
}

export function salvaVista(v: Vista): void {
  try {
    localStorage.setItem(CHIAVE, JSON.stringify(v));
  } catch {
    // spazio pieno o non disponibile: pazienza
  }
}

export interface Confronto {
  formaPrima: number;
  righe: string[];
}

/** Giorni dall'ultima sessione a oggi, in parole. */
export function ultimoAllenamentoTesto(sessioni: readonly Sessione[], oggi: string): string | null {
  let ultima: string | null = null;
  for (const s of sessioni) if (s.data <= oggi && (!ultima || s.data > ultima)) ultima = s.data;
  if (!ultima) return null;
  if (ultima === oggi) return 'Ultimo allenamento: oggi.';
  if (ultima === aggiungiGiorni(oggi, -1)) return 'Ultimo allenamento: ieri.';
  let giorni = 2;
  while (aggiungiGiorni(oggi, -giorni) > ultima) giorni++;
  return `Ultimo allenamento: ${giorni} giorni fa.`;
}

/**
 * Se la forma è scesa dall'ultima volta (di almeno un punto mostrato),
 * le righe che lo spiegano. Altrimenti null.
 */
export function confronta(
  prima: Vista | null,
  ora: { forma: number; livello: number },
  sessioni: readonly Sessione[],
  oggi: string,
): Confronto | null {
  if (!prima) return null;
  const calo = formaIntera(prima.forma) - formaIntera(ora.forma);
  if (calo < 1) return null;
  const righe = [`Dall'ultima volta: −${calo} ${calo === 1 ? 'punto' : 'punti'} di forma.`];
  if (ora.livello < prima.livello) righe.push(`Il coniglio è sceso a ${statoConiglio(ora.livello).nome}.`);
  const ultimo = ultimoAllenamentoTesto(sessioni, oggi);
  if (ultimo) righe.push(ultimo);
  righe.push('La forma cala un po\' ogni giorno: un allenamento la fa risalire.');
  return { formaPrima: prima.forma, righe };
}
