import { PARAMETRI, type GiornoStorico } from '../modello/forma';
import { aggiungiGiorni, lunediDi } from '../util/giorni';
import { obiettivoAl } from './sessioni';
import { TIPI, type Dati, type Sessione, type Tipo } from './tipi';

/** Lo storico degli ultimi `giorni` giorni, oggi compreso. */
export function curvaForma(storico: readonly GiornoStorico[], oggi: string, giorni = 84): GiornoStorico[] {
  const da = aggiungiGiorni(oggi, -(giorni - 1));
  return storico.filter((h) => h.data >= da && h.data <= oggi);
}

export interface Settimana {
  lunedi: string;
  fatte: number; // al massimo 2 al giorno, come nel modello
  obiettivo: number;
}

/** Allenamenti contro obiettivo nelle ultime `n` settimane, la corrente compresa, da quella di `dataInizio`. */
export function allenamentiPerSettimana(
  dati: Pick<Dati, 'sessioni' | 'obiettivi' | 'dataInizio'>,
  oggi: string,
  n = 8,
): Settimana[] {
  const perGiorno = new Map<string, number>();
  for (const s of dati.sessioni) perGiorno.set(s.data, (perGiorno.get(s.data) ?? 0) + 1);
  const questa = lunediDi(oggi);
  const prima = lunediDi(dati.dataInizio);
  const lunedi0 = aggiungiGiorni(questa, -7 * (n - 1));
  const da = lunedi0 > prima ? lunedi0 : prima;
  const quante = Math.round((Date.parse(questa) - Date.parse(da)) / (7 * 864e5)) + 1;
  return Array.from({ length: quante }, (_, i) => {
    const lunedi = aggiungiGiorni(da, 7 * i);
    let fatte = 0;
    for (let g = 0; g < 7; g++) fatte += Math.min(PARAMETRI.maxSessioniGiorno, perGiorno.get(aggiungiGiorni(lunedi, g)) ?? 0);
    const domenica = aggiungiGiorni(lunedi, 6);
    return { lunedi, fatte, obiettivo: obiettivoAl(dati, domenica < oggi ? domenica : oggi) };
  });
}

export interface PerTipo {
  tipo: Tipo;
  sessioni: number;
  minuti: number;
}

/** Sessioni e minuti per tipo negli ultimi `giorni` giorni. */
export function perTipo(sessioni: readonly Sessione[], oggi: string, giorni = 84): PerTipo[] {
  const da = aggiungiGiorni(oggi, -(giorni - 1));
  return TIPI.map((tipo) => {
    const elenco = sessioni.filter((s) => s.tipo === tipo && s.data >= da && s.data <= oggi);
    return { tipo, sessioni: elenco.length, minuti: elenco.reduce((t, s) => t + s.durataMin, 0) };
  });
}

export interface RecordKg {
  nome: string;
  kg: number;
  data: string;
}

export interface RecordPasso {
  minPerKm: number;
  km: number;
  data: string;
}

/** Kg massimi per esercizio (il primo giorno in cui sono stati raggiunti) e passo migliore nella corsa. */
export function record(sessioni: readonly Sessione[]): { kg: RecordKg[]; passo: RecordPasso | null } {
  const kg = new Map<string, RecordKg>();
  let passo: RecordPasso | null = null;
  const ordinate = [...sessioni].sort((a, b) => a.data.localeCompare(b.data) || a.creataIl.localeCompare(b.creataIl));
  for (const s of ordinate) {
    for (const e of s.esercizi ?? []) {
      if (e.kg === undefined || e.kg <= 0) continue;
      const chiave = e.nome.trim().toLocaleLowerCase('it');
      const att = kg.get(chiave);
      if (!att || e.kg > att.kg) kg.set(chiave, { nome: att?.nome ?? e.nome.trim(), kg: e.kg, data: s.data });
    }
    if (s.tipo === 'corsa' && s.distanzaKm && s.distanzaKm > 0) {
      const p = s.durataMin / s.distanzaKm;
      if (!passo || p < passo.minPerKm) passo = { minPerKm: p, km: s.distanzaKm, data: s.data };
    }
  }
  return { kg: [...kg.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'it')), passo };
}

/** "5:42 /km" */
export function passoTesto(minPerKm: number): string {
  let min = Math.floor(minPerKm);
  let sec = Math.round((minPerKm - min) * 60);
  if (sec === 60) {
    min++;
    sec = 0;
  }
  return `${min}:${String(sec).padStart(2, '0')} /km`;
}

/** Sessioni dalla più recente. */
export function sessioniRecenti(sessioni: readonly Sessione[]): Sessione[] {
  return [...sessioni].sort((a, b) => b.data.localeCompare(a.data) || b.creataIl.localeCompare(a.creataIl));
}
