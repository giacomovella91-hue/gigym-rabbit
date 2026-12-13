import { describe, expect, it } from 'vitest';
import { registraSessione } from './registra';
import { datiIniziali, type Dati, type Sessione } from './tipi';

let n = 0;
const s = (data: string, extra: Partial<Sessione> = {}): Sessione => ({
  id: `s${n++}`, data, tipo: 'pesi', durataMin: 45, fatica: 6, creataIl: `${data}T18:00:00.000Z`, ...extra,
});

function conAlbum(d: Dati, oggi: string): Dati {
  // simula l'app aperta: album aggiornato
  return registraSessione(d, s(oggi), oggi).dati;
}

describe('registraSessione', () => {
  it('prima sessione: +6,6 punti, stato 7 → 8 sbloccato', () => {
    const d = datiIniziali('2027-01-04');
    const r = registraSessione(d, s('2027-01-04'), '2027-01-04');
    expect(r.effetto.delta).toBeCloseTo(6.6143, 3);
    expect(r.effetto.livelloPrima).toBe(7);
    expect(r.effetto.livelloDopo).toBe(8);
    expect(r.statiSbloccati).toEqual([8]);
    expect(r.dati.scoperte.map((x) => x.livello)).toEqual([7, 8]);
    expect(r.dati.sessioni).toHaveLength(1);
  });

  it('due sessioni lo stesso giorno: anche gli stati saltati sono sbloccati', () => {
    const d = { ...datiIniziali('2027-01-04'), sessioni: [s('2027-01-04')] };
    const r = registraSessione(d, s('2027-01-04'), '2027-01-04');
    expect(r.effetto.livelloPrima).toBe(8);
    expect(r.effetto.livelloDopo).toBe(9);
    expect(r.statiSbloccati).toEqual([9]);
  });

  it('uno stato già nell\'album non risulta sbloccato di nuovo', () => {
    let d = conAlbum(datiIniziali('2027-01-04'), '2027-01-04'); // 8 scoperto
    d = { ...d, sessioni: [] }; // sessione cancellata: si torna al 7, l'8 resta nell'album
    const r = registraSessione(d, s('2027-01-04'), '2027-01-04');
    expect(r.effetto.livelloDopo).toBe(8);
    expect(r.statiSbloccati).toEqual([]);
  });

  it('la terza sessione del giorno non aggiunge punti', () => {
    const d = { ...datiIniziali('2027-01-04'), sessioni: [s('2027-01-04'), s('2027-01-04')] };
    const r = registraSessione(d, s('2027-01-04'), '2027-01-04');
    expect(r.effetto.delta).toBe(0);
  });

  it('i nomi nuovi degli esercizi entrano nel catalogo', () => {
    const d = { ...datiIniziali('2027-01-04'), catalogoEsercizi: ['Squat'] };
    const r = registraSessione(
      d,
      s('2027-01-04', { esercizi: [{ nome: 'squat', serie: 3, ripetizioni: 10 }, { nome: 'Stacco', serie: 3, ripetizioni: 5 }] }),
      '2027-01-04',
    );
    expect(r.dati.catalogoEsercizi).toEqual(['Squat', 'Stacco']);
  });
});
