/** Giorno locale dell'utente in formato 'YYYY-MM-DD'. Non usare toISOString(): è in UTC. */
export function giornoLocale(d: Date = new Date()): string {
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const gg = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${gg}`;
}

const formatoDataLunga = new Intl.DateTimeFormat('it-IT', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

/** Es. "domenica 13 dicembre". */
export function dataLunga(d: Date = new Date()): string {
  return formatoDataLunga.format(d);
}
