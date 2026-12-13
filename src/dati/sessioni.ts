import { PARAMETRI } from '../modello/forma';
import { aggiungiGiorni, lunediDi } from '../util/giorni';
import { categoria, totale, type Dati, type Esercizio, type Obiettivo, type Sessione, type Tipo } from './tipi';

export const DURATA_PREDEFINITA = 45;
export const FATICA_PREDEFINITA = 6;
export const SERIE_PREDEFINITE = 3;
export const RIPETIZIONI_PREDEFINITE = 10;

const piuRecenteDi = (a: Sessione, b: Sessione) =>
  a.data !== b.data ? a.data > b.data : a.creataIl > b.creataIl;

function piuRecente(sessioni: readonly Sessione[], filtro: (s: Sessione) => boolean): Sessione | undefined {
  let ultima: Sessione | undefined;
  for (const s of sessioni) if (filtro(s) && (!ultima || piuRecenteDi(s, ultima))) ultima = s;
  return ultima;
}

/** Il tipo dell'ultima sessione registrata, per partire già selezionati. */
export function ultimoTipo(sessioni: readonly Sessione[]): Tipo {
  return piuRecente(sessioni, () => true)?.tipo ?? 'pesi';
}

/** Durata e fatica dell'ultima sessione dello stesso tipo. */
export function valoriProposti(sessioni: readonly Sessione[], tipo: Tipo): { durataMin: number; fatica: number } {
  const u = piuRecente(sessioni, (s) => s.tipo === tipo);
  return { durataMin: u?.durataMin ?? DURATA_PREDEFINITA, fatica: u?.fatica ?? FATICA_PREDEFINITA };
}

const stessoNome = (a: string, b: string) => a.trim().toLocaleLowerCase('it') === b.trim().toLocaleLowerCase('it');

/** Serie e ripetizioni dell'ultima volta che ha fatto questo esercizio. */
export function ultimiValoriEsercizio(sessioni: readonly Sessione[], nome: string): Esercizio {
  const u = piuRecente(sessioni, (s) => !!s.esercizi?.some((e) => stessoNome(e.nome, nome)));
  const e = u?.esercizi?.find((x) => stessoNome(x.nome, nome));
  const r: Esercizio = {
    nome: nome.trim(),
    serie: e?.serie ?? SERIE_PREDEFINITE,
    ripetizioni: e?.ripetizioni ?? RIPETIZIONI_PREDEFINITE,
  };
  if (e?.kg !== undefined) r.kg = e.kg;
  return r;
}

/** Aggiunge al catalogo i nomi nuovi (senza distinguere maiuscole e minuscole). */
export function aggiungiAlCatalogo(catalogo: readonly string[], nomi: readonly string[]): string[] {
  const risultato = [...catalogo];
  for (const n of nomi) {
    const pulito = n.trim().replace(/\s+/g, ' ');
    if (pulito && !risultato.some((c) => stessoNome(c, pulito))) risultato.push(pulito);
  }
  return risultato;
}

/** L'obiettivo in vigore quel giorno. */
export function obiettivoAl(dati: Pick<Dati, 'obiettivi'>, giorno: string): Obiettivo {
  const ordinati = [...dati.obiettivi].sort((a, b) => a.da.localeCompare(b.da));
  let v = dati.obiettivi[0]; // come nel modello: prima del primo vale il primo dell'elenco
  for (const o of ordinati) if (o.da <= giorno) v = o;
  return v;
}

/** Il totale settimanale in vigore quel giorno: è quello che usa il coniglio. */
export const obiettivoTotaleAl = (dati: Pick<Dati, 'obiettivi'>, giorno: string) => totale(obiettivoAl(dati, giorno));

export interface GiornoSettimana {
  data: string;
  corsa: number;
  palestra: number;
}

export interface Conteggio {
  corsa: number;
  palestra: number;
}

/**
 * Sessioni per categoria in una settimana. Come nel modello contano al massimo
 * 2 sessioni al giorno: se in un giorno sono di più, valgono le prime registrate.
 */
export function contaSettimana(sessioni: readonly Sessione[], lunedi: string): { giorni: GiornoSettimana[]; fatte: Conteggio } {
  const giorni: GiornoSettimana[] = Array.from({ length: 7 }, (_, i) => ({ data: aggiungiGiorni(lunedi, i), corsa: 0, palestra: 0 }));
  const ordinate = [...sessioni].sort((a, b) => a.creataIl.localeCompare(b.creataIl));
  for (const s of ordinate) {
    const g = giorni.find((x) => x.data === s.data);
    if (g && g.corsa + g.palestra < PARAMETRI.maxSessioniGiorno) g[categoria(s.tipo)]++;
  }
  const fatte = giorni.reduce((t, g) => ({ corsa: t.corsa + g.corsa, palestra: t.palestra + g.palestra }), { corsa: 0, palestra: 0 });
  return { giorni, fatte };
}

/** La settimana di oggi, da lunedì a domenica, con l'obiettivo in vigore oggi. */
export function settimanaCorrente(
  dati: Pick<Dati, 'sessioni' | 'obiettivi'>,
  oggi: string,
): { giorni: GiornoSettimana[]; fatte: Conteggio; obiettivo: Obiettivo } {
  return { ...contaSettimana(dati.sessioni, lunediDi(oggi)), obiettivo: obiettivoAl(dati, oggi) };
}

export function nuovoId(): string {
  return crypto.randomUUID();
}
