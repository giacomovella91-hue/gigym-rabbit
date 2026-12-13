// Export e import del documento Dati: parte pura, senza browser.
import { valida, type EsitoValidazione } from './schema';
import type { Dati, Obiettivo } from './tipi';

export function nomeFileExport(oggi: string): string {
  return `gigym-rabbit-${oggi}.json`;
}

export function serializza(dati: Dati): string {
  return JSON.stringify(dati, null, 2) + '\n';
}

export function leggi(testo: string): EsitoValidazione {
  let x: unknown;
  try {
    x = JSON.parse(testo);
  } catch {
    return { ok: false, errore: 'Il file non è un JSON leggibile' };
  }
  return valida(x);
}

export interface Riepilogo {
  sessioni: number;
  primaSessione: string | null;
  ultimaSessione: string | null;
  dataInizio: string;
  obiettivo: Obiettivo;
  statiScoperti: number;
}

export function riepilogo(dati: Dati): Riepilogo {
  const date = dati.sessioni.map((s) => s.data).sort();
  const obiettivo = [...dati.obiettivi].sort((a, b) => a.da.localeCompare(b.da)).at(-1)!;
  return {
    sessioni: dati.sessioni.length,
    primaSessione: date[0] ?? null,
    ultimaSessione: date.at(-1) ?? null,
    dataInizio: dati.dataInizio,
    obiettivo,
    statiScoperti: dati.scoperte.length,
  };
}
