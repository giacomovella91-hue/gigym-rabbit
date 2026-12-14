// GIGYM RABBIT: modello di forma, implementazione di riferimento.
// Funzioni pure, nessuna dipendenza. Le date sono stringhe 'YYYY-MM-DD' e si
// contano in UTC, cosi' l'ora legale non sposta i giorni.

export const PARAMETRI = {
  tau: 21,              // giorni: quanto lentamente cala la forma
  numeroStati: 20,
  ampiezzaStato: 5,     // punti di forma per stato (20 x 5 = 100)
  sogliaSalita: 1,      // sale quando forma >= livello*5 + 1
  sogliaDiscesa: 6,     // scende quando forma < (livello-1)*5 - 6
  formaRegime: 70,      // forma media a cui tende chi rispetta l'obiettivo
  maxSessioniGiorno: 1, // conta il giorno: altre sessioni nello stesso giorno non danno punti
  formaMax: 100,
};

const GIORNO_MS = 86400000;
const aGiorno = (s) => Math.round(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / GIORNO_MS);
const daGiorno = (n) => new Date(n * GIORNO_MS).toISOString().slice(0, 10);

/** Punti aggiunti da una sessione, dato l'obiettivo settimanale. */
export function puntiPerSessione(obiettivo, P = PARAMETRI) {
  return (P.formaRegime * (1 - Math.exp(-7 / P.tau))) / obiettivo;
}

/** Livello (1..20) che corrisponde a una forma, senza isteresi: serve solo per lo stato iniziale. */
export function livelloDaForma(forma, P = PARAMETRI) {
  return Math.min(P.numeroStati, Math.floor(forma / P.ampiezzaStato) + 1);
}

/** Applica le soglie asimmetriche al livello corrente. */
export function aggiornaLivello(livello, forma, P = PARAMETRI) {
  while (livello < P.numeroStati && forma >= livello * P.ampiezzaStato + P.sogliaSalita) livello++;
  while (livello > 1 && forma < (livello - 1) * P.ampiezzaStato - P.sogliaDiscesa) livello--;
  return livello;
}

function obiettivoAl(obiettivi, giorno) {
  // obiettivi: [{ da: 'YYYY-MM-DD', valore: 3 }], vale l'ultimo con da <= giorno
  let v = obiettivi[0].valore;
  for (const o of [...obiettivi].sort((a, b) => aGiorno(a.da) - aGiorno(b.da))) {
    if (aGiorno(o.da) <= giorno) v = o.valore;
  }
  return v;
}

/**
 * Ricostruisce forma e livello giorno per giorno, da dataInizio a oggi compreso.
 * Lo stato non si salva mai: si ricalcola sempre da qui, cosi' import, modifiche
 * e cancellazioni di sessioni restano coerenti.
 *
 * input = { sessioni: [{ data }], obiettivi: [{ da, valore }], formaIniziale, dataInizio, oggi }
 */
export function calcolaForma(input, P = PARAMETRI) {
  const { sessioni, obiettivi, formaIniziale, dataInizio, oggi } = input;
  const g0 = aGiorno(dataInizio), gN = aGiorno(oggi);
  const perGiorno = new Map();
  for (const s of sessioni) {
    const g = aGiorno(s.data);
    if (g < g0 || g > gN) continue;
    perGiorno.set(g, (perGiorno.get(g) || 0) + 1);
  }
  const decadimento = Math.exp(-1 / P.tau);
  let forma = formaIniziale;
  let livello = livelloDaForma(forma, P);
  let livelloMax = livello;
  const storico = [];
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
export function effettoSessione(input, nuovaSessione, P = PARAMETRI) {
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
