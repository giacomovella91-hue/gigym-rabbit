import { describe, expect, it } from 'vitest';
import { confronta, ultimoAllenamentoTesto } from './vista';
import type { Sessione } from './tipi';

const s = (data: string): Sessione => ({ id: data, data, tipo: 'corsa', durataMin: 30, fatica: 5, creataIl: `${data}T10:00:00Z` });

describe('dall\'ultima volta', () => {
  it('nessun messaggio alla prima apertura o se la forma è salita', () => {
    expect(confronta(null, { forma: 40, livello: 8 }, [], '2027-01-10')).toBeNull();
    expect(confronta({ data: '2027-01-09', forma: 36, livello: 8 }, { forma: 43, livello: 9 }, [], '2027-01-10')).toBeNull();
  });

  it('meno di un punto mostrato: niente', () => {
    expect(confronta({ data: '2027-01-09', forma: 40.9, livello: 9 }, { forma: 40.1, livello: 9 }, [], '2027-01-10')).toBeNull();
  });

  it('spiega il calo, lo stato perso e l\'ultimo allenamento', () => {
    const c = confronta(
      { data: '2027-01-07', forma: 64.2, livello: 13 },
      { forma: 55.9, livello: 12 },
      [s('2027-01-06'), s('2027-01-04')],
      '2027-01-10',
    );
    expect(c?.formaPrima).toBe(64.2);
    expect(c?.righe).toEqual([
      'Dall\'ultima volta: −9 punti di forma.',
      'Il coniglio è sceso a Manubri.',
      'Ultimo allenamento: 4 giorni fa.',
      'La forma cala un po\' ogni giorno: un allenamento la fa risalire.',
    ]);
  });

  it('ultimo allenamento in parole', () => {
    expect(ultimoAllenamentoTesto([], '2027-01-10')).toBeNull();
    expect(ultimoAllenamentoTesto([s('2027-01-10')], '2027-01-10')).toBe('Ultimo allenamento: oggi.');
    expect(ultimoAllenamentoTesto([s('2027-01-09')], '2027-01-10')).toBe('Ultimo allenamento: ieri.');
    expect(ultimoAllenamentoTesto([s('2027-01-08')], '2027-01-10')).toBe('Ultimo allenamento: 2 giorni fa.');
  });
});
