import { livelloDaForma, type GiornoStorico } from '../modello/forma';
import type { Scoperta } from './tipi';

/**
 * Tutti gli stati toccati dallo storico, con il primo giorno in cui sono stati
 * raggiunti. Comprende lo stato di partenza (scoperto il primo giorno) e gli
 * stati saltati: se in un giorno il livello passa dal 7 al 9, anche l'8 conta.
 */
export function scoperteDaStorico(formaIniziale: number, storico: readonly GiornoStorico[]): Scoperta[] {
  if (storico.length === 0) return [];
  const trovate = new Map<number, string>();
  let prec = livelloDaForma(formaIniziale);
  trovate.set(prec, storico[0].data);
  for (const h of storico) {
    const passo = h.livello > prec ? 1 : -1;
    for (let l = prec; l !== h.livello; ) {
      l += passo;
      if (!trovate.has(l)) trovate.set(l, h.data);
    }
    prec = h.livello;
  }
  return [...trovate].map(([livello, data]) => ({ livello, data }));
}

/**
 * Aggiunge all'album gli stati nuovi trovati nello storico. Quelli già presenti
 * restano com'erano, anche se le sessioni che li avevano sbloccati non ci sono
 * più. Se non c'è niente di nuovo restituisce lo stesso array.
 */
export function aggiornaScoperte(
  scoperte: readonly Scoperta[],
  formaIniziale: number,
  storico: readonly GiornoStorico[],
): readonly Scoperta[] {
  const note = new Set(scoperte.map((s) => s.livello));
  const nuove = scoperteDaStorico(formaIniziale, storico).filter((s) => !note.has(s.livello));
  if (nuove.length === 0) return scoperte;
  return [...scoperte, ...nuove].sort((a, b) => a.livello - b.livello);
}

/** Livelli presenti in `dopo` e non in `prima`: servono per "Nuovo stato sbloccato". */
export function statiNuovi(prima: readonly Scoperta[], dopo: readonly Scoperta[]): number[] {
  const note = new Set(prima.map((s) => s.livello));
  return dopo.filter((s) => !note.has(s.livello)).map((s) => s.livello);
}
