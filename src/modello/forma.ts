// GIGYM RABBIT: modello di forma.
// Porting di riferimento/forma.mjs: stessa logica, stessi parametri, con i tipi.
// Funzioni pure. Le date sono stringhe 'YYYY-MM-DD' e si contano in UTC,
// così l'ora legale non sposta i giorni.

export interface Parametri {
  tau: number; // giorni: quanto lentamente cala la forma
  numeroStati: number;
  ampiezzaStato: number; // punti di forma per stato (20 x 5 = 100)
  sogliaSalita: number; // sale quando forma >= livello*5 + 1
  sogliaDiscesa: number; // scende quando forma < (livello-1)*5 - 6
  formaRegime: number; // forma media a cui tende chi rispetta l'obiettivo
  maxSessioniGiorno: number; // oltre la seconda sessione nello stesso giorno non conta
  formaMax: number;
}

// Tarati con simulazioni: non cambiarli senza chiedere (vedi CLAUDE.md).
export const PARAMETRI: Readonly<Parametri> = {
  tau: 21,
  numeroStati: 20,
  ampiezzaStato: 5,
  sogliaSalita: 1,
  sogliaDiscesa: 6,
  formaRegime: 70,
  maxSessioniGiorno: 2,
  formaMax: 100,
};

export interface Obiettivo {
  da: string; // 'YYYY-MM-DD'
  valore: number;
}

export interface InputForma {
  sessioni: readonly { data: string }[];
  obiettivi: readonly Obiettivo[];
  formaIniziale: number;
  dataInizio: string;
  oggi: string;
}

export interface GiornoStorico {
  data: string;
  forma: number;
  livello: number;
}

export interface RisultatoForma {
  forma: number;
  livello: number;
  livelloMax: number;
  prossimaSoglia: number | null;
  storico: GiornoStorico[];
}

export interface EffettoSessione {
  formaPrima: number;
  formaDopo: number;
  delta: number;
  livelloPrima: number;
  livelloDopo: number;
  nuovoStatoSbloccato: boolean;
  prossimaSoglia: number | null;
  mancano: number;
}

const GIORNO_MS = 86400000;
const aGiorno = (s: string): number =>
  Math.round(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / GIORNO_MS);
const daGiorno = (n: number): string => new Date(n * GIORNO_MS).toISOString().slice(0, 10);

/** Punti aggiunti da una sessione, dato l'obiettivo settimanale. */
export function puntiPerSessione(obiettivo: number, P: Parametri = PARAMETRI): number {
  return (P.formaRegime * (1 - Math.exp(-7 / P.tau))) / obiettivo;
}

/** Livello (1..20) che corrisponde a una forma, senza isteresi: serve solo per lo stato iniziale. */
export function livelloDaForma(forma: number, P: Parametri = PARAMETRI): number {
  return Math.min(P.numeroStati, Math.floor(forma / P.ampiezzaStato) + 1);
}

/** Applica le soglie asimmetriche al livello corrente. */
export function aggiornaLivello(livello: number, forma: number, P: Parametri = PARAMETRI): number {
  while (livello < P.numeroStati && forma >= livello * P.ampiezzaStato + P.sogliaSalita) livello++;
  while (livello > 1 && forma < (livello - 1) * P.ampiezzaStato - P.sogliaDiscesa) livello--;
  return livello;
}

function obiettivoAl(obiettivi: readonly Obiettivo[], giorno: number): number {
  // vale l'ultimo obiettivo con da <= giorno; prima del primo vale il primo dell'elenco
  let v = obiettivi[0].valore;
  for (const o of [...obiettivi].sort((a, b) => aGiorno(a.da) - aGiorno(b.da))) {
    if (aGiorno(o.da) <= giorno) v = o.valore;
  }
  return v;
}

/**
 * Ricostruisce forma e livello giorno per giorno, da dataInizio a oggi compreso.
 * Lo stato non si salva mai: si ricalcola sempre da qui, così import, modifiche
 * e cancellazioni di sessioni restano coerenti.
 */
export function calcolaForma(input: InputForma, P: Parametri = PARAMETRI): RisultatoForma {
  const { sessioni, obiettivi, formaIniziale, dataInizio, oggi } = input;
  const g0 = aGiorno(dataInizio);
  const gN = aGiorno(oggi);
  const perGiorno = new Map<number, number>();
  for (const s of sessioni) {
    const g = aGiorno(s.data);
    if (g < g0 || g > gN) continue;
    perGiorno.set(g, (perGiorno.get(g) || 0) + 1);
  }
  const decadimento = Math.exp(-1 / P.tau);
  let forma = formaIniziale;
  let livello = livelloDaForma(forma, P);
  let livelloMax = livello;
  const storico: GiornoStorico[] = [];
  for (let g = g0; g <= gN; g++) {
    if (g > g0) forma *= decadimento;
    const n = Math.min(P.maxSessioniGiorno, perGiorno.get(g) || 0);
    forma = Math.min(P.formaMax, forma + n * puntiPerSessione(obiettivoAl(obiettivi, g), P));
    livello = aggiornaLivello(livello, forma, P);
    livelloMax = Math.max(livelloMax, livello);
    storico.push({ data: daGiorno(g), forma, livello });
  }
  const prossimaSoglia = livello < P.numeroStati ? livello * P.ampiezzaStato + P.sogliaSalita : null;
  return { forma, livello, livelloMax, prossimaSoglia, storico };
}

/** Effetto di una nuova sessione, per la schermata "dopo il salvataggio". */
export function effettoSessione(
  input: InputForma,
  nuovaSessione: { data: string },
  P: Parametri = PARAMETRI,
): EffettoSessione {
  const prima = calcolaForma(input, P);
  const dopo = calcolaForma({ ...input, sessioni: [...input.sessioni, nuovaSessione] }, P);
  return {
    formaPrima: prima.forma,
    formaDopo: dopo.forma,
    delta: dopo.forma - prima.forma,
    livelloPrima: prima.livello,
    livelloDopo: dopo.livello,
    nuovoStatoSbloccato: dopo.livelloMax > prima.livelloMax,
    prossimaSoglia: dopo.prossimaSoglia,
    mancano: dopo.prossimaSoglia === null ? 0 : Math.max(0, dopo.prossimaSoglia - dopo.forma),
  };
}
