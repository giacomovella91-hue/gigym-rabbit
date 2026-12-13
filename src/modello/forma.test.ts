import { describe, expect, it } from 'vitest';
import riferimento from '../../riferimento/casi-test.json';
import { calcolaForma, effettoSessione, type InputForma } from './forma';

// Stessi controlli di riferimento/verifica.mjs.
const vicino = (a: number, b: number) => Math.abs(a - b) < 0.01;

function cambiDiLivello(storico: { data: string; livello: number }[]): [string, number][] {
  const cambi: [string, number][] = [];
  let prec: number | null = null;
  for (const h of storico) {
    if (prec !== null && h.livello !== prec) cambi.push([h.data, h.livello]);
    prec = h.livello;
  }
  return cambi;
}

describe('modello di forma: casi di riferimento/casi-test.json', () => {
  it.each(riferimento.casi.map((c) => [c.nome, c] as const))('%s', (_nome, c) => {
    const r = calcolaForma(c.input as InputForma);
    expect(vicino(r.forma, c.atteso.forma), `forma ${r.forma} invece di ${c.atteso.forma}`).toBe(true);
    expect(r.livello).toBe(c.atteso.livello);
    expect(r.livelloMax).toBe(c.atteso.livelloMax);
    expect(r.prossimaSoglia).toBe(c.atteso.prossimaSoglia);
    expect(cambiDiLivello(r.storico)).toEqual(c.atteso.cambiDiLivello);
  });

  it(riferimento.effetto.nome, () => {
    const { input, nuovaSessione, atteso } = riferimento.effetto;
    const e = effettoSessione(input as InputForma, nuovaSessione);
    for (const [k, v] of Object.entries(atteso)) {
      const reale = e[k as keyof typeof e];
      if (typeof v === 'number') expect(vicino(reale as number, v), `${k}: ${reale} invece di ${v}`).toBe(true);
      else expect(reale, k).toBe(v);
    }
  });
});
