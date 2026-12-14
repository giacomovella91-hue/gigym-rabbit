import { aggiungiGiorni, lunediDi } from '../util/giorni';
import { record } from './statistiche';
import { categoria, type Sessione } from './tipi';

const ordina = (sessioni: readonly Sessione[]) =>
  [...sessioni].sort((a, b) => a.data.localeCompare(b.data) || a.creataIl.localeCompare(b.creataIl));

const chiave = (nome: string) => nome.trim().replace(/\s+/g, ' ').toLocaleLowerCase('it');

export interface Totali {
  /** volte = giorni con almeno un'attività di quella categoria, come per il coniglio */
  corsa: { volte: number; km: number; min: number; /** min/km sulle corse con i km, null se nessuna */ passo: number | null };
  palestra: { volte: number; min: number };
}

/** Totali di una settimana, da `lunedi` a `fino` (domenica se omesso). Le volte sono giorni; km e minuti si sommano. */
export function totaliSettimana(sessioni: readonly Sessione[], lunedi: string, fino?: string): Totali {
  const ultimo = fino ?? aggiungiGiorni(lunedi, 6);
  const t: Totali = { corsa: { volte: 0, km: 0, min: 0, passo: null }, palestra: { volte: 0, min: 0 } };
  let minConKm = 0;
  const giorniCorsa = new Set<string>();
  const giorniPalestra = new Set<string>();
  for (const s of sessioni) {
    if (s.data < lunedi || s.data > ultimo) continue;
    if (categoria(s.tipo) === 'corsa') {
      giorniCorsa.add(s.data);
      t.corsa.min += s.durataMin;
      if (s.distanzaKm && s.distanzaKm > 0) {
        t.corsa.km += s.distanzaKm;
        minConKm += s.durataMin;
      }
    } else {
      giorniPalestra.add(s.data);
      t.palestra.min += s.durataMin;
    }
  }
  t.corsa.volte = giorniCorsa.size;
  t.palestra.volte = giorniPalestra.size;
  if (t.corsa.km > 0) t.corsa.passo = minConKm / t.corsa.km;
  t.corsa.km = Math.round(t.corsa.km * 100) / 100;
  return t;
}

/** Questa settimana (fino a oggi) e la settimana scorsa intera. */
export function confrontoSettimane(sessioni: readonly Sessione[], oggi: string): { questa: Totali; scorsa: Totali } {
  const lunedi = lunediDi(oggi);
  return { questa: totaliSettimana(sessioni, lunedi, oggi), scorsa: totaliSettimana(sessioni, aggiungiGiorni(lunedi, -7)) };
}

export interface CorsaSettimana {
  lunedi: string;
  km: number;
  passo: number | null;
}

/** Km e passo medio delle ultime `n` settimane, la corrente compresa, da quella di `dataInizio`. */
export function corsaPerSettimana(sessioni: readonly Sessione[], dataInizio: string, oggi: string, n = 8): CorsaSettimana[] {
  const questa = lunediDi(oggi);
  const prima = lunediDi(dataInizio);
  const lunedi0 = aggiungiGiorni(questa, -7 * (n - 1));
  const da = lunedi0 > prima ? lunedi0 : prima;
  const quante = Math.round((Date.parse(questa) - Date.parse(da)) / (7 * 864e5)) + 1;
  return Array.from({ length: quante }, (_, i) => {
    const lunedi = aggiungiGiorni(da, 7 * i);
    const { corsa } = totaliSettimana(sessioni, lunedi);
    return { lunedi, km: corsa.km, passo: corsa.passo };
  });
}

export interface Volta {
  data: string;
  serie: number;
  ripetizioni: number;
  kg?: number;
}

export interface ProgressoEsercizio {
  nome: string;
  /** dalla più vecchia alla più recente */
  volte: Volta[];
  /** kg massimi, il primo giorno in cui sono stati raggiunti */
  record: { kg: number; data: string } | null;
}

/** Per ogni esercizio, tutte le volte che l'ha fatto. Prima quelli fatti più di recente. */
export function progressiEsercizi(sessioni: readonly Sessione[]): ProgressoEsercizio[] {
  const mappa = new Map<string, ProgressoEsercizio>();
  for (const s of ordina(sessioni)) {
    for (const e of s.esercizi ?? []) {
      const k = chiave(e.nome);
      if (!k) continue;
      let p = mappa.get(k);
      if (!p) mappa.set(k, (p = { nome: e.nome.trim(), volte: [], record: null }));
      p.nome = e.nome.trim(); // il nome scritto per ultimo
      const v: Volta = { data: s.data, serie: e.serie, ripetizioni: e.ripetizioni };
      if (e.kg !== undefined && e.kg > 0) {
        v.kg = e.kg;
        if (!p.record || e.kg > p.record.kg) p.record = { kg: e.kg, data: s.data };
      }
      p.volte.push(v);
    }
  }
  return [...mappa.values()].sort(
    (a, b) => b.volte.at(-1)!.data.localeCompare(a.volte.at(-1)!.data) || a.nome.localeCompare(b.nome, 'it'),
  );
}

export type NuovoRecord =
  | { tipo: 'passo'; valore: number }
  | { tipo: 'distanza'; valore: number }
  | { tipo: 'kg'; nome: string; valore: number };

/**
 * I record che questa sessione batte rispetto a tutte le altre.
 * La prima volta non è un record: serve un valore precedente da superare.
 */
export function nuoviRecord(altre: readonly Sessione[], s: Sessione): NuovoRecord[] {
  const r: NuovoRecord[] = [];
  if (s.tipo === 'corsa' && s.distanzaKm && s.distanzaKm > 0) {
    const prima = record(altre);
    const passo = s.durataMin / s.distanzaKm;
    if (prima.passo && passo < prima.passo.valore) r.push({ tipo: 'passo', valore: passo });
    if (prima.distanza && s.distanzaKm > prima.distanza.valore) r.push({ tipo: 'distanza', valore: s.distanzaKm });
  }
  if (s.esercizi?.length) {
    const prima = new Map(progressiEsercizi(altre).map((p) => [chiave(p.nome), p.record]));
    for (const e of s.esercizi) {
      const rec = prima.get(chiave(e.nome));
      if (e.kg && rec && e.kg > rec.kg) r.push({ tipo: 'kg', nome: e.nome.trim(), valore: e.kg });
    }
  }
  return r;
}
