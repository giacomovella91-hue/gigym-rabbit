import { describe, expect, it } from 'vitest';
import * as rif from '../../riferimento/forma.mjs';
import { calcolaForma, effettoSessione, type InputForma } from './forma';

// Confronto con l'implementazione di riferimento su storie casuali (ma ripetibili):
// i risultati devono essere identici, storico compreso.

function generatore(seme: number) {
  return () => {
    seme |= 0;
    seme = (seme + 0x6d2b79f5) | 0;
    let t = Math.imul(seme ^ (seme >>> 15), 1 | seme);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GIORNO_MS = 86400000;
const data = (base: number, delta: number) => new Date(base + delta * GIORNO_MS).toISOString().slice(0, 10);

function storiaCasuale(caso: () => number): { input: InputForma; nuova: { data: string } } {
  const intero = (min: number, max: number) => min + Math.floor(caso() * (max - min + 1));
  // inizio tra il 2026 e il 2028, così si attraversano più cambi d'ora
  const base = Date.UTC(2026, 0, 1) + intero(0, 1000) * GIORNO_MS;
  const durata = intero(0, 400);
  const sessioni: { data: string }[] = [];
  const quante = intero(0, durata);
  for (let i = 0; i < quante; i++) {
    const giorno = intero(-10, durata + 10); // anche fuori intervallo
    const ripetizioni = caso() < 0.1 ? intero(2, 4) : 1; // più sessioni nello stesso giorno
    for (let j = 0; j < ripetizioni; j++) sessioni.push({ data: data(base, giorno) });
  }
  const obiettivi = Array.from({ length: intero(1, 4) }, () => ({
    da: data(base, intero(-30, durata)), // non in ordine, a volte prima dell'inizio
    valore: intero(1, 7),
  }));
  const formaIniziale = caso() < 0.5 ? 30 : caso() * 100;
  return {
    input: { sessioni, obiettivi, formaIniziale, dataInizio: data(base, 0), oggi: data(base, durata) },
    nuova: { data: data(base, intero(0, durata)) },
  };
}

describe('confronto con riferimento/forma.mjs', () => {
  it('500 storie casuali danno risultati identici', () => {
    const caso = generatore(20261213);
    for (let i = 0; i < 500; i++) {
      const { input, nuova } = storiaCasuale(caso);
      expect(calcolaForma(input), `storia ${i}`).toEqual(rif.calcolaForma(input));
      expect(effettoSessione(input, nuova), `effetto ${i}`).toEqual(rif.effettoSessione(input, nuova));
    }
  });
});
