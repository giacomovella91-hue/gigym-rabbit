// Numeri mostrati all'utente, in italiano.
const unDecimale = new Intl.NumberFormat('it-IT', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: 'always',
});

/** La forma si mostra per difetto: 65,6 è ancora "65" se la soglia è 66. */
export const formaIntera = (forma: number) => Math.floor(forma);

/** "+6,4" */
export const puntiTesto = (delta: number) => unDecimale.format(Math.round(delta * 10) / 10);

/** Punti mancanti arrotondati per eccesso: "Mancano 2 punti", "Manca 1 punto". */
export function mancanoTesto(mancano: number): string {
  const n = Math.max(1, Math.ceil(mancano - 1e-9));
  return n === 1 ? 'Manca 1 punto' : `Mancano ${n} punti`;
}

/** Legge un numero scritto con la virgola o con il punto. undefined se vuoto, NaN se non valido. */
export function leggiNumero(testo: string): number | undefined {
  const t = testo.trim().replace(',', '.');
  if (t === '') return undefined;
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
}

const numeroBreve = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 2 });
export const numeroTesto = (n: number) => numeroBreve.format(n);
