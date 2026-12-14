import type { GiornoStorico } from '../modello/forma';
import { aggiungiGiorni, lunediDi } from '../util/giorni';
import { contaSettimana, obiettivoAl, type Conteggio } from './sessioni';
import type { Dati, Obiettivo, Sessione } from './tipi';

/** Lo storico degli ultimi `giorni` giorni, oggi compreso. */
export function curvaForma(storico: readonly GiornoStorico[], oggi: string, giorni = 84): GiornoStorico[] {
  const da = aggiungiGiorni(oggi, -(giorni - 1));
  return storico.filter((h) => h.data >= da && h.data <= oggi);
}

export interface Settimana {
  lunedi: string;
  fatte: Conteggio; // giorni con almeno un'attività di quella categoria
  obiettivo: Obiettivo;
}

/** Allenamenti contro obiettivo nelle ultime `n` settimane, la corrente compresa, da quella di `dataInizio`. */
export function allenamentiPerSettimana(
  dati: Pick<Dati, 'sessioni' | 'obiettivi' | 'dataInizio'>,
  oggi: string,
  n = 8,
): Settimana[] {
  const questa = lunediDi(oggi);
  const prima = lunediDi(dati.dataInizio);
  const lunedi0 = aggiungiGiorni(questa, -7 * (n - 1));
  const da = lunedi0 > prima ? lunedi0 : prima;
  const quante = Math.round((Date.parse(questa) - Date.parse(da)) / (7 * 864e5)) + 1;
  return Array.from({ length: quante }, (_, i) => {
    const lunedi = aggiungiGiorni(da, 7 * i);
    const { fatte } = contaSettimana(dati.sessioni, lunedi);
    const domenica = aggiungiGiorni(lunedi, 6);
    return { lunedi, fatte, obiettivo: obiettivoAl(dati, domenica < oggi ? domenica : oggi) };
  });
}

export interface RecordCorsa {
  /** min/km per il passo, km per la distanza */
  valore: number;
  km: number;
  data: string;
}

/** Record della corsa: passo migliore e corsa più lunga (il primo giorno in cui sono stati raggiunti). */
export function record(sessioni: readonly Sessione[]): { passo: RecordCorsa | null; distanza: RecordCorsa | null } {
  let passo: RecordCorsa | null = null;
  let distanza: RecordCorsa | null = null;
  const ordinate = [...sessioni].sort((a, b) => a.data.localeCompare(b.data) || a.creataIl.localeCompare(b.creataIl));
  for (const s of ordinate) {
    if (s.tipo !== 'corsa' || !s.distanzaKm || s.distanzaKm <= 0) continue;
    const p = s.durataMin / s.distanzaKm;
    if (!passo || p < passo.valore) passo = { valore: p, km: s.distanzaKm, data: s.data };
    if (!distanza || s.distanzaKm > distanza.valore) distanza = { valore: s.distanzaKm, km: s.distanzaKm, data: s.data };
  }
  return { passo, distanza };
}

/** "5:42 /km" */
export function passoTesto(minPerKm: number): string {
  let min = Math.floor(minPerKm);
  let sec = Math.round((minPerKm - min) * 60);
  if (sec === 60) {
    min++;
    sec = 0;
  }
  return `${min}:${String(sec).padStart(2, '0')} /km`;
}

/** Sessioni dalla più recente. */
export function sessioniRecenti(sessioni: readonly Sessione[]): Sessione[] {
  return [...sessioni].sort((a, b) => b.data.localeCompare(a.data) || b.creataIl.localeCompare(a.creataIl));
}
