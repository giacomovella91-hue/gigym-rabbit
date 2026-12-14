import { describe, expect, it } from 'vitest';
import { cambiaObiettivo, eliminaSessione, modificaSessione, periodoTemporaneo, ricomincia } from './modifica';
import { formaDaDati } from './forma-dati';
import { registraSessione } from './registra';
import { obiettivoTotaleAl } from './sessioni';
import { allenamentiPerSettimana, curvaForma, passoTesto, record, sessioniRecenti } from './statistiche';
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

  it('settimane: giorni di corsa e di palestra, obiettivo della settimana', () => {
    const dati = {
      dataInizio: '2026-12-01',
      obiettivi: [{ da: '2027-01-01', corsa: 1, palestra: 2 }, { da: '2027-01-13', corsa: 1, palestra: 3 }],
      sessioni: [s('2027-01-04'), s('2027-01-04', { tipo: 'corsa' }), s('2027-01-04'), s('2027-01-06', { tipo: 'yoga' }), s('2027-01-11')],
    };
    const w = allenamentiPerSettimana(dati, '2027-01-13', 3);
    expect(w.map((x) => [x.lunedi, x.fatte, x.obiettivo.palestra])).toEqual([
      ['2026-12-28', { corsa: 0, palestra: 0 }, 2],
      ['2027-01-04', { corsa: 1, palestra: 2 }, 2],
      ['2027-01-11', { corsa: 0, palestra: 1 }, 3],
    ]);
    // niente settimane prima di quella di dataInizio
    expect(allenamentiPerSettimana({ ...dati, dataInizio: '2027-01-06' }, '2027-01-13', 8).map((x) => x.lunedi)).toEqual([
      '2027-01-04',
      '2027-01-11',
    ]);
  });

  it('record della corsa: passo migliore e distanza più lunga', () => {
    const el = [
      s('2027-01-04', { esercizi: [{ nome: 'Squat', serie: 3, ripetizioni: 10, kg: 40 }] }),
      s('2027-01-05', { tipo: 'corsa', durataMin: 30, distanzaKm: 5 }),
      s('2027-01-07', { tipo: 'corsa', durataMin: 60, distanzaKm: 11 }),
      s('2027-01-08', { tipo: 'corsa', durataMin: 70, distanzaKm: 11 }),
      s('2027-01-09', { tipo: 'corsa', durataMin: 20 }),
    ];
    const r = record(el);
    expect(r.passo?.data).toBe('2027-01-07');
    expect(passoTesto(r.passo!.valore)).toBe('5:27 /km');
    expect(r.distanza).toEqual({ valore: 11, km: 11, data: '2027-01-07' });
    expect(passoTesto(5.999)).toBe('6:00 /km');
    expect(record([])).toEqual({ passo: null, distanza: null });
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
    d = cambiaObiettivo(d, { corsa: 2, palestra: 2 }, '2027-01-10');
    d = cambiaObiettivo(d, { corsa: 2, palestra: 3 }, '2027-01-10');
    expect(d.obiettivi).toEqual([{ da: '2027-01-04', corsa: 1, palestra: 2 }, { da: '2027-01-10', corsa: 2, palestra: 3 }]);
    expect(obiettivoTotaleAl(d, '2027-01-09')).toBe(3);
    expect(obiettivoTotaleAl(d, '2027-01-10')).toBe(5);
  });

  it('obiettivo temporaneo: vale fino a una data, poi torna quello abituale', () => {
    let d = datiIniziali('2027-01-04'); // corsa 1, palestra 2
    d = cambiaObiettivo(d, { corsa: 0, palestra: 2 }, '2027-01-10', '2027-01-31');
    expect(obiettivoTotaleAl(d, '2027-01-31')).toBe(2);
    expect(obiettivoTotaleAl(d, '2027-02-01')).toBe(3);
    expect(periodoTemporaneo(d, '2027-01-12')).toEqual({ fino: '2027-01-31', poi: { da: '2027-02-01', corsa: 1, palestra: 2 } });
    expect(periodoTemporaneo(d, '2027-02-01')).toBeNull();
    // cambiarlo di nuovo durante il periodo tiene lo stesso ritorno
    const d2 = cambiaObiettivo(d, { corsa: 0, palestra: 3 }, '2027-01-15', '2027-01-25');
    expect(d2.obiettivi.at(-1)).toEqual({ da: '2027-01-26', corsa: 1, palestra: 2 });
    // un cambio "da oggi in poi" toglie il ritorno programmato
    const d3 = cambiaObiettivo(d, { corsa: 1, palestra: 3 }, '2027-01-15');
    expect(periodoTemporaneo(d3, '2027-01-15')).toBeNull();
    expect(obiettivoTotaleAl(d3, '2027-03-01')).toBe(4);
  });

  it('una sessione prima dell\'inizio sposta l\'inizio e aggiunge punti', () => {
    const d = datiIniziali('2027-01-10');
    const r = registraSessione(d, s('2027-01-09'), '2027-01-10');
    expect(r.dati.dataInizio).toBe('2027-01-09');
    expect(r.effetto.delta).toBeGreaterThan(6);
    expect(formaDaDati(r.dati, '2027-01-10').forma).toBeCloseTo(r.effetto.formaDopo, 9);
    // modificare spostando la data prima dell'inizio fa lo stesso
    const m = modificaSessione(r.dati, { ...r.sessione, data: '2027-01-05' }, '2027-01-10');
    expect(m.dati.dataInizio).toBe('2027-01-05');
  });

  it('ricomincia da zero: via sessioni, esercizi e album, resta l\'obiettivo', () => {
    let d = datiIniziali('2027-01-04', { corsa: 2, palestra: 3 });
    d = registraSessione({ ...d, catalogoEsercizi: ['Squat'] }, s('2027-01-05'), '2027-01-10').dati;
    const r = ricomincia(d, '2027-01-10');
    expect(r.sessioni).toEqual([]);
    expect(r.scoperte).toEqual([]);
    expect(r.dataInizio).toBe('2027-01-10');
    expect(r.obiettivi).toEqual([{ da: '2027-01-10', corsa: 2, palestra: 3 }]);
    expect(r.catalogoEsercizi).toEqual([]);
    expect(formaDaDati(r, '2027-01-10').livello).toBe(7);
  });
});
