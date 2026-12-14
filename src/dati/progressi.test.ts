import { describe, expect, it } from 'vitest';
import { confrontoSettimane, corsaPerSettimana, nuoviRecord, progressiEsercizi, totaliSettimana } from './progressi';
import type { Sessione } from './tipi';

let n = 0;
const s = (data: string, extra: Partial<Sessione> = {}): Sessione => ({
  id: `p${n++}`, data, tipo: 'pesi', durataMin: 45, fatica: 6, creataIl: `${data}T18:00:00.000Z`, ...extra,
});
const corsa = (data: string, km: number | undefined, min: number) => s(data, { tipo: 'corsa', distanzaKm: km, durataMin: min });

describe('progressi', () => {
  it('totali della settimana: giorni, km, tempo, passo medio solo sulle corse con i km', () => {
    const t = totaliSettimana([corsa('2027-01-04', 5, 30), corsa('2027-01-06', 10, 50), corsa('2027-01-07', undefined, 20), s('2027-01-05', { tipo: 'yoga', durataMin: 60 }), s('2027-01-05', { tipo: 'cardio', durataMin: 20 }), s('2027-01-11')], '2027-01-04');
    expect(t.corsa).toEqual({ volte: 3, km: 15, min: 100, passo: 80 / 15 });
    // yoga e cardio dello stesso giorno: un ingresso in palestra, minuti sommati
    expect(t.palestra).toEqual({ volte: 1, min: 80 });
  });

  it('confronto: questa settimana fino a oggi, la scorsa intera', () => {
    const sessioni = [corsa('2026-12-29', 6, 36), corsa('2027-01-03', 4, 24), corsa('2027-01-05', 8, 44), corsa('2027-01-08', 5, 25)];
    const c = confrontoSettimane(sessioni, '2027-01-06');
    expect(c.scorsa.corsa.km).toBe(10);
    expect(c.questa.corsa.km).toBe(8);
    expect(c.questa.corsa.passo).toBe(5.5);
  });

  it('corsa per settimana, da quella di inizio', () => {
    const w = corsaPerSettimana([corsa('2027-01-05', 5, 30), corsa('2027-01-12', 7, 35)], '2027-01-04', '2027-01-13', 8);
    expect(w).toEqual([
      { lunedi: '2027-01-04', km: 5, passo: 6 },
      { lunedi: '2027-01-11', km: 7, passo: 5 },
    ]);
  });

  it('esercizi: volte in ordine, record di kg, nomi senza maiuscole', () => {
    const p = progressiEsercizi([
      s('2027-01-08', { esercizi: [{ nome: 'squat', serie: 3, ripetizioni: 8, kg: 45 }] }),
      s('2027-01-04', { esercizi: [{ nome: 'Squat', serie: 3, ripetizioni: 10, kg: 40 }, { nome: 'Plank', serie: 3, ripetizioni: 1 }] }),
      s('2027-01-10', { esercizi: [{ nome: 'Squat ', serie: 4, ripetizioni: 8, kg: 45 }] }),
    ]);
    expect(p.map((x) => x.nome)).toEqual(['Squat', 'Plank']);
    expect(p[0].volte.map((v) => v.kg)).toEqual([40, 45, 45]);
    expect(p[0].record).toEqual({ kg: 45, data: '2027-01-08' });
    expect(p[1].record).toBeNull();
  });

  it('nuovi record: solo se battono un valore precedente', () => {
    const altre = [corsa('2027-01-04', 5, 30), s('2027-01-05', { esercizi: [{ nome: 'Squat', serie: 3, ripetizioni: 10, kg: 40 }] })];
    expect(nuoviRecord(altre, corsa('2027-01-07', 6, 33))).toEqual([
      { tipo: 'passo', valore: 5.5 },
      { tipo: 'distanza', valore: 6 },
    ]);
    expect(nuoviRecord(altre, corsa('2027-01-07', 4, 30))).toEqual([]);
    expect(nuoviRecord([], corsa('2027-01-07', 6, 33))).toEqual([]);
    const pesi = s('2027-01-08', { esercizi: [{ nome: 'squat', serie: 3, ripetizioni: 8, kg: 42.5 }, { nome: 'Panca', serie: 3, ripetizioni: 8, kg: 30 }] });
    expect(nuoviRecord(altre, pesi)).toEqual([{ tipo: 'kg', nome: 'squat', valore: 42.5 }]);
  });
});
