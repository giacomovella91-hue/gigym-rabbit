import { describe, expect, it } from 'vitest';
import { formaIntera, leggiNumero, mancanoTesto, puntiTesto } from './testi';

describe('testi', () => {
  it('punti con un decimale e il segno', () => {
    expect(puntiTesto(6.6143)).toBe('+6,6');
    expect(puntiTesto(6.36)).toBe('+6,4');
    expect(puntiTesto(0)).toBe('+0,0');
  });

  it('forma per difetto, mancano per eccesso', () => {
    expect(formaIntera(65.99)).toBe(65);
    expect(mancanoTesto(1.2)).toBe('Mancano 2 punti');
    expect(mancanoTesto(0.3)).toBe('Manca 1 punto');
    expect(mancanoTesto(2)).toBe('Mancano 2 punti');
  });

  it('numeri con la virgola', () => {
    expect(leggiNumero('5,2')).toBe(5.2);
    expect(leggiNumero(' 10 ')).toBe(10);
    expect(leggiNumero('')).toBeUndefined();
    expect(leggiNumero('5,2,1')).toBeNaN();
    expect(leggiNumero('-3')).toBeNaN();
  });
});
