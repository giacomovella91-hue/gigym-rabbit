import { describe, expect, it } from 'vitest';
import { isData, valida } from './schema';
import { datiIniziali, type Dati } from './tipi';

const sessione = {
  id: 'a1',
  data: '2027-01-04',
  tipo: 'pesi',
  durataMin: 45,
  fatica: 7,
  esercizi: [{ nome: 'Squat', serie: 3, ripetizioni: 10, kg: 40 }],
  note: 'ok',
  creataIl: '2027-01-04T18:30:00.000Z',
};

function con(modifica: (d: Record<string, unknown>) => void): unknown {
  const d = JSON.parse(JSON.stringify({ ...datiIniziali('2027-01-04'), sessioni: [sessione] }));
  modifica(d);
  return d;
}

describe('schema dei dati', () => {
  it('accetta i dati iniziali e una sessione completa', () => {
    expect(valida(datiIniziali('2027-01-04')).ok).toBe(true);
    const r = valida(con(() => {}));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.dati.sessioni[0]).toEqual(sessione);
  });

  it('toglie i campi sconosciuti', () => {
    const r = valida(con((d) => { d.extra = 1; (d.sessioni as Record<string, unknown>[])[0].x = 2; }));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect('extra' in r.dati).toBe(false);
      expect('x' in r.dati.sessioni[0]).toBe(false);
    }
  });

  const casiNonValidi: [string, (d: Record<string, unknown>) => void][] = [
    ['versione diversa', (d) => { d.versione = 3; }],
    ['data di inizio impossibile', (d) => { d.dataInizio = '2027-02-30'; }],
    ['nessun obiettivo', (d) => { d.obiettivi = []; }],
    ['obiettivo 8', (d) => { d.obiettivi = [{ da: '2027-01-04', corsa: 8, palestra: 0 }]; }],
    ['obiettivo zero', (d) => { d.obiettivi = [{ da: '2027-01-04', corsa: 0, palestra: 0 }]; }],
    ['obiettivo versione 1 in dati versione 2', (d) => { d.obiettivi = [{ da: '2027-01-04', valore: 3 }]; }],
    ['tipo sconosciuto', (d) => { (d.sessioni as Record<string, unknown>[])[0].tipo = 'nuoto'; }],
    ['fatica 0', (d) => { (d.sessioni as Record<string, unknown>[])[0].fatica = 0; }],
    ['data della sessione in un altro formato', (d) => { (d.sessioni as Record<string, unknown>[])[0].data = '04/01/2027'; }],
    ['id ripetuti', (d) => { d.sessioni = [sessione, sessione]; }],
    ['esercizio senza nome', (d) => {
      (d.sessioni as Record<string, unknown>[])[0].esercizi = [{ nome: '', serie: 3, ripetizioni: 10 }];
    }],
    ['album con stato 21', (d) => { d.scoperte = [{ livello: 21, data: '2027-01-04' }]; }],
    ['album con stato ripetuto', (d) => {
      d.scoperte = [{ livello: 7, data: '2027-01-04' }, { livello: 7, data: '2027-01-05' }];
    }],
  ];
  it.each(casiNonValidi)('rifiuta: %s', (_nome, modifica) => {
    const r = valida(con(modifica));
    expect(r.ok).toBe(false);
  });

  it('converte i dati della versione 1 tenendo lo stesso totale', () => {
    const v1 = { ...(con(() => {}) as object), versione: 1, obiettivi: [{ da: '2027-01-04', valore: 3 }, { da: '2027-02-01', valore: 1 }] };
    const r = valida(v1);
    expect(r.ok && r.dati.versione).toBe(2);
    expect(r.ok && r.dati.obiettivi).toEqual([
      { da: '2027-01-04', corsa: 1, palestra: 2 },
      { da: '2027-02-01', corsa: 0, palestra: 1 },
    ]);
  });

  it('rifiuta cose che non sono dati', () => {
    for (const x of [null, 3, 'ciao', [], {}]) expect(valida(x).ok).toBe(false);
  });

  it('riconosce le date reali', () => {
    expect(isData('2028-02-29')).toBe(true);
    expect(isData('2027-02-29')).toBe(false);
    expect(isData('2027-1-4')).toBe(false);
  });

  it('il tipo Dati e la validazione coincidono', () => {
    const d: Dati = datiIniziali('2027-01-04', { corsa: 2, palestra: 3 });
    const r = valida(d);
    expect(r.ok && r.dati).toEqual(d);
  });
});
