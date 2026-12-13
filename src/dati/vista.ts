// L'ultima forma vista sulla Home, per spiegare cosa è cambiato da allora.
// Si salva a parte (localStorage), non fa parte dei dati né dell'export.
import { aggiungiGiorni } from '../util/giorni';
import { formaIntera } from '../util/testi';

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

export function cancellaVista(): void {
  try {
    localStorage.removeItem(CHIAVE);
  } catch {
    // niente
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
  /** Una riga breve, es. "−6 da ieri". */
  testo: string;
}

/** Se la forma mostrata è scesa dall'ultima apertura, di quanto e da quando. Altrimenti null. */
export function confronta(prima: Vista | null, ora: { forma: number }, oggi: string): Confronto | null {
  if (!prima) return null;
  const calo = formaIntera(prima.forma) - formaIntera(ora.forma);
  if (calo < 1) return null;
  let giorni = 0;
  while (giorni < 400 && aggiungiGiorni(oggi, -giorni) > prima.data) giorni++;
  const quando = giorni <= 0 ? 'oggi' : giorni === 1 ? 'da ieri' : `in ${giorni} giorni`;
  return { formaPrima: prima.forma, testo: `−${calo} forma ${quando}` };
}
