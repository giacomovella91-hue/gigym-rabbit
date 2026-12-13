import { PARAMETRI } from '../modello/forma';

/**
 * Quanto manca alla prossima soglia, da 0 a 1, dentro lo stato attuale:
 * 0 all'inizio della fascia dello stato, 1 alla soglia di salita.
 */
export function avanzamento(forma: number, livello: number): number {
  if (livello >= PARAMETRI.numeroStati) return 1;
  const base = (livello - 1) * PARAMETRI.ampiezzaStato;
  const soglia = livello * PARAMETRI.ampiezzaStato + PARAMETRI.sogliaSalita;
  return Math.min(1, Math.max(0, (forma - base) / (soglia - base)));
}
