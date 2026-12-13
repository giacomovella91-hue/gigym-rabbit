import { describe, expect, it } from 'vitest';
import { aggiornaScoperte } from './album';
import { formaDaDati } from './forma-dati';
import { leggi, nomeFileExport, riepilogo, serializza } from './scambio';
import { datiIniziali, TIPI, type Dati, type Sessione } from './tipi';

// Criterio della fase 3: un export importato su un'installazione pulita dà la
// stessa forma e lo stesso album.

function generatore(seme: number) {
  return () => {
    seme = (seme + 0x6d2b79f5) | 0;
    let t = Math.imul(seme ^ (seme >>> 15), 1 | seme);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const GIORNO_MS = 86400000;
const giorno = (base: string, delta: number) =>
  new Date(Date.parse(`${base}T00:00:00Z`) + delta * GIORNO_MS).toISOString().slice(0, 10);

/** Simula mesi di uso: sessioni, cambi di obiettivo, cancellazioni, aperture dell'app. */
function usoSimulato(caso: () => number): { dati: Dati; oggi: string } {
  const intero = (min: number, max: number) => min + Math.floor(caso() * (max - min + 1));
  const inizio = giorno('2027-01-01', intero(0, 300));
  let dati = datiIniziali(inizio, { corsa: intero(0, 3), palestra: intero(1, 4) });
  const durata = intero(1, 240);
  let n = 0;
  for (let d = 0; d <= durata; d++) {
    const oggi = giorno(inizio, d);
    if (caso() < 0.45) {
      const tipo = TIPI[intero(0, 3)];
      const s: Sessione = {
        id: `s${n++}`,
        data: caso() < 0.15 ? giorno(oggi, -1) : oggi,
        tipo,
        durataMin: intero(1, 24) * 5,
        fatica: intero(1, 10),
        creataIl: new Date(Date.parse(`${oggi}T19:00:00Z`)).toISOString(),
      };
      if (tipo === 'corsa' && caso() < 0.7) s.distanzaKm = Math.round(caso() * 150) / 10;
      if (tipo === 'pesi') s.esercizi = [{ nome: 'Squat', serie: 3, ripetizioni: 10, kg: intero(10, 80) }];
      if (caso() < 0.2) s.note = 'nota';
      dati = { ...dati, sessioni: [...dati.sessioni, s] };
    }
    if (caso() < 0.02) dati = { ...dati, obiettivi: [...dati.obiettivi, { da: oggi, corsa: intero(0, 3), palestra: intero(1, 4) }] };
    if (caso() < 0.03 && dati.sessioni.length > 0) {
      dati = { ...dati, sessioni: dati.sessioni.filter((_, i) => i !== intero(0, dati.sessioni.length - 1)) };
    }
    if (caso() < 0.5) {
      // apertura dell'app: l'album si aggiorna
      const r = formaDaDati(dati, oggi);
      dati = { ...dati, scoperte: [...aggiornaScoperte(dati.scoperte, dati.formaIniziale, r.storico)] };
    }
  }
  const oggi = giorno(inizio, durata);
  const r = formaDaDati(dati, oggi);
  dati = { ...dati, scoperte: [...aggiornaScoperte(dati.scoperte, dati.formaIniziale, r.storico)] };
  return { dati, oggi };
}

describe('export e import', () => {
  it('nome del file', () => {
    expect(nomeFileExport('2027-03-08')).toBe('gigym-rabbit-2027-03-08.json');
  });

  it('200 storie: dopo export e import, stessa forma e stesso album', () => {
    const caso = generatore(1312);
    for (let i = 0; i < 200; i++) {
      const { dati, oggi } = usoSimulato(caso);
      const importati = leggi(serializza(dati));
      expect(importati.ok, `storia ${i}`).toBe(true);
      if (!importati.ok) continue;
      expect(importati.dati, `storia ${i}`).toEqual(dati);
      const prima = formaDaDati(dati, oggi);
      const dopo = formaDaDati(importati.dati, oggi);
      expect(dopo).toEqual(prima);
      expect(aggiornaScoperte(importati.dati.scoperte, importati.dati.formaIniziale, dopo.storico)).toEqual(
        dati.scoperte,
      );
    }
  });

  it('rifiuta un file non JSON', () => {
    const r = leggi('ciao');
    expect(r.ok).toBe(false);
  });

  it('riepilogo per la conferma', () => {
    const d = datiIniziali('2027-01-04');
    d.obiettivi.push({ da: '2027-02-01', corsa: 1, palestra: 3 });
    d.sessioni.push(
      { id: 'b', data: '2027-02-10', tipo: 'yoga', durataMin: 60, fatica: 4, creataIl: '2027-02-10T18:00:00Z' },
      { id: 'a', data: '2027-01-05', tipo: 'corsa', durataMin: 30, fatica: 6, creataIl: '2027-01-05T18:00:00Z' },
    );
    expect(riepilogo(d)).toEqual({
      sessioni: 2,
      primaSessione: '2027-01-05',
      ultimaSessione: '2027-02-10',
      dataInizio: '2027-01-04',
      obiettivo: { da: '2027-02-01', corsa: 1, palestra: 3 },
      statiScoperti: 0,
    });
  });
});
