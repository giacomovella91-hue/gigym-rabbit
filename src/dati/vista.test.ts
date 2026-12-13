import { describe, expect, it } from 'vitest';
import { confronta } from './vista';

describe('dall\'ultima volta', () => {
  it('nessun messaggio alla prima apertura o se la forma è salita', () => {
    expect(confronta(null, { forma: 40 }, '2027-01-10')).toBeNull();
    expect(confronta({ data: '2027-01-09', forma: 36, livello: 8 }, { forma: 43 }, '2027-01-10')).toBeNull();
  });

  it('meno di un punto mostrato: niente', () => {
    expect(confronta({ data: '2027-01-09', forma: 40.9, livello: 9 }, { forma: 40.1 }, '2027-01-10')).toBeNull();
  });

  it('una riga breve con il calo e da quando', () => {
    const c = confronta({ data: '2027-01-07', forma: 64.2, livello: 13 }, { forma: 55.9 }, '2027-01-10');
    expect(c).toEqual({ formaPrima: 64.2, testo: '−9 forma in 3 giorni' });
    expect(confronta({ data: '2027-01-09', forma: 40, livello: 9 }, { forma: 37 }, '2027-01-10')?.testo).toBe('−3 forma da ieri');
  });
});
