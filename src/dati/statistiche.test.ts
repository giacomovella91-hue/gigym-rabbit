import { describe, expect, it } from 'vitest';
import { cambiaObiettivo, eliminaSessione, modificaSessione } from './modifica';
import { formaDaDati } from './forma-dati';
import { registraSessione } from './registra';
import { obiettivoAl } from './sessioni';
import { allenamentiPerSettimana, curvaForma, passoTesto, perTipo, record, sessioniRecenti } from './statistiche';
import { datiIniziali, type Sessione } from './tipi';

let n = 0;
const s = (data: string, extra: Partial<Sessione> = {}): Sessione => ({
  id: `s${n++}`, data, tipo: 'pesi', durataMin: 45, fatica: 6, creataIl: `${data}T18:00:00.000Z`, ...extra,
});

describe('statistiche', () => {
  it('curva: ultime 12 settimane', () => {
    const d = datiIniziali('2026-09-01');
    const storico = formaDaDati(d, '2027-01-10').storico;
    const c = curvaForma(storico, '2027-01-10');
    expect(c).toHaveLength(84);
    expect(c.at(-1)?.data).toBe('2027-01-10');
    expect(c[0].data).toBe('2026-10-19');
  });

  it('settimane: da lunedì, al massimo 2 al giorno, obiettivo della settimana', () => {
    const dati = {
      dataInizio: '2026-12-01',
      obiettivi: [{ da: '2027-01-01', valore: 3 }, { da: '2027-01-13', valore: 4 }],
      sessioni: [s('2027-01-04'), s('2027-01-04'), s('2027-01-04'), s('2027-01-06'), s('2027-01-11')],
    };
    const w = allenamentiPerSettimana(dati, '2027-01-13', 3);
    expect(w).toEqual([
      { lunedi: '2026-12-28', fatte: 0, obiettivo: 3 },
      { lunedi: '2027-01-04', fatte: 3, obiettivo: 3 },
      { lunedi: '2027-01-11', fatte: 1, obiettivo: 4 },
    ]);
    // niente settimane prima di quella di dataInizio
    expect(allenamentiPerSettimana({ ...dati, dataInizio: '2027-01-06' }, '2027-01-13', 8).map((x) => x.lunedi)).toEqual([
      '2027-01-04',
      '2027-01-11',
    ]);
  });

  it('per tipo: sessioni e minuti nelle ultime 12 settimane', () => {
    const el = [s('2027-01-10', { tipo: 'corsa', durataMin: 30 }), s('2027-01-09', { tipo: 'corsa', durataMin: 40 }), s('2026-01-01', { tipo: 'yoga' })];
    const r = perTipo(el, '2027-01-10');
    expect(r.find((x) => x.tipo === 'corsa')).toEqual({ tipo: 'corsa', sessioni: 2, minuti: 70 });
    expect(r.find((x) => x.tipo === 'yoga')?.sessioni).toBe(0);
  });

  it('record: kg massimi (primo giorno raggiunto) e passo migliore', () => {
    const el = [
      s('2027-01-04', { esercizi: [{ nome: 'Squat', serie: 3, ripetizioni: 10, kg: 40 }] }),
      s('2027-01-06', { esercizi: [{ nome: 'squat', serie: 3, ripetizioni: 8, kg: 45 }, { nome: 'Plank', serie: 3, ripetizioni: 1 }] }),
      s('2027-01-08', { esercizi: [{ nome: 'Squat', serie: 3, ripetizioni: 8, kg: 45 }] }),
      s('2027-01-05', { tipo: 'corsa', durataMin: 30, distanzaKm: 5 }),
      s('2027-01-07', { tipo: 'corsa', durataMin: 60, distanzaKm: 11 }),
      s('2027-01-09', { tipo: 'corsa', durataMin: 20 }),
    ];
    const r = record(el);
    expect(r.kg).toEqual([{ nome: 'Squat', kg: 45, data: '2027-01-06' }]);
    expect(r.passo?.data).toBe('2027-01-07');
    expect(passoTesto(r.passo!.minPerKm)).toBe('5:27 /km');
    expect(passoTesto(5.999)).toBe('6:00 /km');
  });

  it('sessioni dalla più recente', () => {
    const a = s('2027-01-04'), b = s('2027-01-06'), c = s('2027-01-06', { creataIl: '2027-01-06T20:00:00Z' });
    expect(sessioniRecenti([a, b, c]).map((x) => x.id)).toEqual([c.id, b.id, a.id]);
  });
});

describe('modifica ed eliminazione', () => {
  const oggi = '2027-01-10';
  const base = () => {
    let d = datiIniziali('2027-01-04');
    for (const g of ['2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07']) d = registraSessione(d, s(g), oggi).dati;
    return d;
  };

  it('eliminare abbassa la forma ma l\'album resta', () => {
    const d = base();
    const r = eliminaSessione(d, d.sessioni[3].id, oggi);
    expect(r.dati.sessioni).toHaveLength(3);
    expect(r.formaDopo).toBeLessThan(r.formaPrima);
    expect(r.dati.scoperte).toEqual(d.scoperte);
  });

  it('modificare la data ricalcola la forma', () => {
    const d = base();
    const spostata = { ...d.sessioni[0], data: '2027-01-09' };
    const r = modificaSessione(d, spostata, oggi);
    expect(r.dati.sessioni.find((x) => x.id === spostata.id)?.data).toBe('2027-01-09');
    expect(r.formaDopo).toBeGreaterThan(r.formaPrima); // più recente, meno calo
  });

  it('cambio di obiettivo: vale da oggi, sostituisce un cambio dello stesso giorno', () => {
    let d = datiIniziali('2027-01-04');
    d = cambiaObiettivo(d, 4, '2027-01-10');
    d = cambiaObiettivo(d, 5, '2027-01-10');
    expect(d.obiettivi).toEqual([{ da: '2027-01-04', valore: 3 }, { da: '2027-01-10', valore: 5 }]);
    expect(obiettivoAl(d, '2027-01-09')).toBe(3);
    expect(obiettivoAl(d, '2027-01-10')).toBe(5);
  });
});
