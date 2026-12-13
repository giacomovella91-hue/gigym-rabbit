/** Giorno locale dell'utente in formato 'YYYY-MM-DD'. Non usare toISOString(): è in UTC. */
export function giornoLocale(d: Date = new Date()): string {
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const gg = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${gg}`;
}

/** Da 'YYYY-MM-DD' a una Date a mezzogiorno locale (lontano dai cambi d'ora). */
export function daGiornoLocale(s: string): Date {
  return new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10), 12);
}

const formatoDataLunga = new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
const formatoDataBreve = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', year: 'numeric' });

/** Es. "domenica 13 dicembre". */
export function dataLunga(d: Date = new Date()): string {
  return formatoDataLunga.format(d);
}

/** Da '2026-12-13' a "13 dic 2026". */
export function dataBreve(s: string): string {
  return formatoDataBreve.format(daGiornoLocale(s));
}
