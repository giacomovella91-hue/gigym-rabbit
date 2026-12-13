// Aritmetica sulle date 'YYYY-MM-DD', contate in UTC come nel modello.
const GIORNO_MS = 86400000;
const aMs = (s: string) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));

export function aggiungiGiorni(s: string, n: number): string {
  return new Date(aMs(s) + n * GIORNO_MS).toISOString().slice(0, 10);
}

/** 0 = lunedì … 6 = domenica */
export function giornoSettimana(s: string): number {
  return (new Date(aMs(s)).getUTCDay() + 6) % 7;
}

export function lunediDi(s: string): string {
  return aggiungiGiorni(s, -giornoSettimana(s));
}
