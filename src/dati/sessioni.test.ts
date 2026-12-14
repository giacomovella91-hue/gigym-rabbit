import { describe, expect, it } from 'vitest';
import {
  aggiungiAlCatalogo,
  obiettivoAl,
  obiettivoTotaleAl,
  settimanaCorrente,
  ultimiValoriEsercizio,
  ultimoTipo,
  valoriProposti,
} from './sessioni';
import type { Sessione } from './tipi';

let n = 0;
const s = (data: string, extra: Partial<Sessione> = {}): Sessione => ({
  id: `s${n++}`,
  data,
  tipo: 'pesi',
  durataMin: 45,
  fatica: 6,
  creataIl: `${data}T18:00:00.000Z`,
  ...extra,
});

describe('valori proposti', () => {
  it('senza sessioni: pesi, 45 minuti, fatica 6', () => {
    expect(ultimoTipo([])).toBe('pesi');
    expect(valoriProposti([], 'corsa')).toEqual({ durataMin: 45, fatica: 6 });
  });

  it('prende l\'ultima sessione dello stesso tipo, per data e poi per ora di creazione', () => {
    const elenco = [
      s('2027-01-10', { tipo: 'corsa', durataMin: 30, fatica: 5 }),
      s('2027-01-12', { tipo: 'corsa', durataMin: 40, fatica: 7, creataIl: '2027-01-12T07:00:00Z' }),
      s('2027-01-12', { tipo: 'corsa', durataMin: 50, fatica: 8, creataIl: '2027-01-12T19:00:00Z' }),
      s('2027-01-11', { tipo: 'yoga', durataMin: 60, fatica: 3 }),
      s('2027-01-09', { tipo: 'pesi' }),
    ];
    expect(valoriProposti(elenco, 'corsa')).toEqual({ durataMin: 50, fatica: 8 });
    expect(valoriProposti(elenco, 'yoga')).toEqual({ durataMin: 60, fatica: 3 });
    expect(ultimoTipo(elenco)).toBe('corsa');
  });
});

describe('esercizi', () => {
  const elenco = [
    s('2027-01-04', { esercizi: [{ nome: 'Squat', serie: 3, ripetizioni: 10, kg: 30 }] }),
    s('2027-01-08', { esercizi: [{ nome: 'squat ', serie: 4, ripetizioni: 8, kg: 35 }, { nome: 'Plank', serie: 3, ripetizioni: 1 }] }),
  ];

  it('ricompila con i valori dell\'ultima volta, senza badare alle maiuscole', () => {
    expect(ultimiValoriEsercizio(elenco, 'Squat')).toEqual({ nome: 'Squat', serie: 4, ripetizioni: 8, kg: 35 });
    expect(ultimiValoriEsercizio(elenco, 'Plank')).toEqual({ nome: 'Plank', serie: 3, ripetizioni: 1 });
  });

  it('un esercizio mai fatto parte da 3 × 10', () => {
    expect(ultimiValoriEsercizio(elenco, 'Affondi')).toEqual({ nome: 'Affondi', serie: 3, ripetizioni: 10 });
  });

  it('il catalogo non duplica i nomi', () => {
    expect(aggiungiAlCatalogo(['Squat'], [' squat', 'Panca  piana', 'Panca piana', ''])).toEqual(['Squat', 'Panca piana']);
  });
});

describe('settimana corrente', () => {
  const obiettivi = [{ da: '2027-01-01', corsa: 1, palestra: 2 }, { da: '2027-01-11', corsa: 2, palestra: 2 }];

  it('va da lunedì a domenica e conta i giorni per categoria', () => {
    // mercoledì 13 gennaio 2027
    const sessioni = [
      s('2027-01-10'), // domenica della settimana prima
      s('2027-01-11', { tipo: 'corsa' }),
      s('2027-01-13', { tipo: 'yoga' }), s('2027-01-13', { tipo: 'corsa' }), s('2027-01-13', { tipo: 'pesi' }),
      s('2027-01-14', { tipo: 'pesi' }), s('2027-01-14', { tipo: 'corsi' }),
    ];
    const w = settimanaCorrente({ sessioni, obiettivi }, '2027-01-13');
    expect(w.giorni.map((g) => g.data)).toEqual([
      '2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15', '2027-01-16', '2027-01-17',
    ]);
    // yoga e pesi del 13 sono un giorno di palestra; pesi e corso del 14 anche
    expect(w.giorni.map((g) => [g.corsa, g.palestra])).toEqual([[1, 0], [0, 0], [1, 1], [0, 1], [0, 0], [0, 0], [0, 0]]);
    expect(w.fatte).toEqual({ corsa: 2, palestra: 2 });
    expect(w.obiettivo).toEqual({ da: '2027-01-11', corsa: 2, palestra: 2 });
  });

  it('di domenica la settimana è quella appena finita', () => {
    expect(settimanaCorrente({ sessioni: [], obiettivi }, '2027-01-17').giorni[0].data).toBe('2027-01-11');
  });

  it('obiettivo in vigore', () => {
    expect(obiettivoTotaleAl({ obiettivi }, '2027-01-10')).toBe(3);
    expect(obiettivoTotaleAl({ obiettivi }, '2027-01-11')).toBe(4);
    expect(obiettivoTotaleAl({ obiettivi }, '2026-12-01')).toBe(3);
    expect(obiettivoAl({ obiettivi }, '2027-01-12').corsa).toBe(2);
  });
});
