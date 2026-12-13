import { describe, expect, it } from 'vitest';
import { aggiornaScoperte, scoperteDaStorico, statiNuovi } from './album';

const g = (data: string, livello: number) => ({ data, forma: 0, livello });

describe('album', () => {
  it('lo stato di partenza è scoperto il primo giorno', () => {
    expect(scoperteDaStorico(30, [g('2027-01-04', 7)])).toEqual([{ livello: 7, data: '2027-01-04' }]);
  });

  it('gli stati saltati entrano nell\'album', () => {
    const s = scoperteDaStorico(30, [g('2027-01-04', 7), g('2027-01-05', 9)]);
    expect(s).toEqual([
      { livello: 7, data: '2027-01-04' },
      { livello: 8, data: '2027-01-05' },
      { livello: 9, data: '2027-01-05' },
    ]);
  });

  it('un salto già il primo giorno conta dallo stato di partenza', () => {
    const s = scoperteDaStorico(30, [g('2027-01-04', 9)]);
    expect(s.map((x) => x.livello)).toEqual([7, 8, 9]);
  });

  it('anche scendendo si scoprono stati', () => {
    const s = scoperteDaStorico(30, [g('2027-01-04', 7), g('2027-01-09', 6), g('2027-01-14', 5)]);
    expect(s).toContainEqual({ livello: 5, data: '2027-01-14' });
  });

  it('le scoperte già fatte restano, con la loro data, anche se lo storico cambia', () => {
    const album = [
      { livello: 7, data: '2027-01-04' },
      { livello: 8, data: '2027-01-10' },
    ];
    // storico senza più l'8 (sessioni cancellate) e con un nuovo 6
    const nuovo = aggiornaScoperte(album, 30, [g('2027-01-04', 7), g('2027-01-20', 6)]);
    expect(nuovo).toEqual([
      { livello: 6, data: '2027-01-20' },
      { livello: 7, data: '2027-01-04' },
      { livello: 8, data: '2027-01-10' },
    ]);
  });

  it('senza novità restituisce lo stesso array', () => {
    const album = [{ livello: 7, data: '2027-01-04' }];
    expect(aggiornaScoperte(album, 30, [g('2027-01-04', 7)])).toBe(album);
  });

  it('statiNuovi trova solo quelli non ancora nell\'album', () => {
    const prima = [{ livello: 7, data: 'x' }];
    const dopo = [...prima, { livello: 8, data: 'y' }, { livello: 9, data: 'y' }];
    expect(statiNuovi(prima, dopo)).toEqual([8, 9]);
    expect(statiNuovi(dopo, dopo)).toEqual([]);
  });
});
