import { OBIETTIVO_MAX, TIPI, type Dati, type Esercizio, type Obiettivo, type Sessione } from './tipi';

export type EsitoValidazione = { ok: true; dati: Dati } | { ok: false; errore: string };

class ErroreSchema extends Error {}

const isOggetto = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);

function verifica(condizione: boolean, messaggio: string): asserts condizione {
  if (!condizione) throw new ErroreSchema(messaggio);
}

/** true per una data reale in formato 'YYYY-MM-DD'. */
export function isData(x: unknown): x is string {
  if (typeof x !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(x)) return false;
  const d = new Date(`${x}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === x;
}

const isNumero = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const isIntero = (x: unknown, min: number, max: number): x is number =>
  Number.isInteger(x) && (x as number) >= min && (x as number) <= max;

function esercizio(x: unknown, dove: string): Esercizio {
  verifica(isOggetto(x), `${dove}: non è un esercizio`);
  verifica(typeof x.nome === 'string' && x.nome.trim() !== '', `${dove}: nome mancante`);
  verifica(isIntero(x.serie, 0, 1000), `${dove}: serie non valide`);
  verifica(isIntero(x.ripetizioni, 0, 10000), `${dove}: ripetizioni non valide`);
  verifica(x.kg === undefined || (isNumero(x.kg) && x.kg >= 0), `${dove}: kg non validi`);
  const e: Esercizio = { nome: x.nome, serie: x.serie, ripetizioni: x.ripetizioni };
  if (x.kg !== undefined) e.kg = x.kg;
  return e;
}

function sessione(x: unknown, i: number): Sessione {
  const dove = `sessione ${i + 1}`;
  verifica(isOggetto(x), `${dove}: non è una sessione`);
  verifica(typeof x.id === 'string' && x.id !== '', `${dove}: id mancante`);
  verifica(isData(x.data), `${dove}: data non valida`);
  verifica(TIPI.includes(x.tipo as never), `${dove}: tipo non valido`);
  verifica(isNumero(x.durataMin) && x.durataMin > 0 && x.durataMin <= 24 * 60, `${dove}: durata non valida`);
  verifica(isIntero(x.fatica, 1, 10), `${dove}: fatica non valida`);
  verifica(
    x.distanzaKm === undefined || (isNumero(x.distanzaKm) && x.distanzaKm >= 0),
    `${dove}: distanza non valida`,
  );
  verifica(x.esercizi === undefined || Array.isArray(x.esercizi), `${dove}: esercizi non validi`);
  verifica(x.note === undefined || typeof x.note === 'string', `${dove}: note non valide`);
  verifica(
    typeof x.creataIl === 'string' && !Number.isNaN(Date.parse(x.creataIl)),
    `${dove}: data di creazione non valida`,
  );
  const s: Sessione = {
    id: x.id,
    data: x.data,
    tipo: x.tipo as Sessione['tipo'],
    durataMin: x.durataMin,
    fatica: x.fatica,
    creataIl: x.creataIl,
  };
  if (x.distanzaKm !== undefined) s.distanzaKm = x.distanzaKm;
  if (x.esercizi !== undefined)
    s.esercizi = (x.esercizi as unknown[]).map((e, j) => esercizio(e, `${dove}, esercizio ${j + 1}`));
  if (x.note !== undefined) s.note = x.note;
  return s;
}

function controlla(x: unknown): Dati {
  verifica(isOggetto(x), 'Il file non contiene dati di GIGYM RABBIT');
  verifica(x.versione === 1 || x.versione === 2, 'Versione dei dati non supportata');
  verifica(isData(x.dataInizio), 'Data di inizio non valida');
  verifica(isNumero(x.formaIniziale) && x.formaIniziale >= 0 && x.formaIniziale <= 100, 'Forma iniziale non valida');

  verifica(Array.isArray(x.obiettivi) && x.obiettivi.length > 0, 'Obiettivo settimanale mancante');
  const v1 = x.versione === 1;
  const obiettivi = x.obiettivi.map((o: unknown, i: number): Obiettivo => {
    const dove = `Obiettivo ${i + 1} non valido`;
    verifica(isOggetto(o) && isData(o.da), dove);
    if (v1) {
      // Versione 1: un solo numero. Si divide tenendo lo stesso totale,
      // così la forma calcolata non cambia.
      verifica(isIntero(o.valore, 1, 7), dove);
      const corsa = o.valore >= 2 ? 1 : 0;
      return { da: o.da, corsa, palestra: o.valore - corsa };
    }
    verifica(isIntero(o.corsa, 0, OBIETTIVO_MAX) && isIntero(o.palestra, 0, OBIETTIVO_MAX), dove);
    verifica(o.corsa + o.palestra >= 1, dove);
    return { da: o.da, corsa: o.corsa, palestra: o.palestra };
  });

  verifica(Array.isArray(x.sessioni), 'Elenco delle sessioni mancante');
  const sessioni = x.sessioni.map(sessione);
  const id = new Set(sessioni.map((s) => s.id));
  verifica(id.size === sessioni.length, 'Ci sono sessioni con lo stesso id');

  verifica(
    Array.isArray(x.catalogoEsercizi) && x.catalogoEsercizi.every((n) => typeof n === 'string'),
    'Catalogo degli esercizi non valido',
  );

  verifica(Array.isArray(x.scoperte), 'Album mancante');
  const scoperte = x.scoperte.map((s: unknown, i: number) => {
    verifica(isOggetto(s) && isIntero(s.livello, 1, 20) && isData(s.data), `Album: voce ${i + 1} non valida`);
    return { livello: s.livello, data: s.data };
  });
  verifica(new Set(scoperte.map((s) => s.livello)).size === scoperte.length, 'Album: stati ripetuti');

  return {
    versione: 2,
    dataInizio: x.dataInizio,
    formaIniziale: x.formaIniziale,
    obiettivi,
    sessioni,
    catalogoEsercizi: [...(x.catalogoEsercizi as string[])],
    scoperte,
  };
}

/** Controlla che x sia un documento Dati valido. Restituisce una copia pulita. */
export function valida(x: unknown): EsitoValidazione {
  try {
    return { ok: true, dati: controlla(x) };
  } catch (e) {
    if (e instanceof ErroreSchema) return { ok: false, errore: e.message };
    throw e;
  }
}
