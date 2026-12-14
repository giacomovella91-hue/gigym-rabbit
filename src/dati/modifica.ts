import { aggiungiGiorni } from '../util/giorni';
import { aggiornaScoperte } from './album';
import { conInizioFino, formaDaDati } from './forma-dati';
import { aggiungiAlCatalogo, obiettivoAl } from './sessioni';
import { datiIniziali, type Dati, type Obiettivo, type Sessione } from './tipi';

export interface EsitoModifica {
  dati: Dati;
  formaPrima: number;
  formaDopo: number;
  livelloPrima: number;
  livelloDopo: number;
}

/** Applica un cambiamento alle sessioni e ricalcola. L'album non perde mai stati. */
function applica(dati: Dati, oggi: string, nuovi: Dati): EsitoModifica {
  const prima = formaDaDati(dati, oggi);
  const dopo = formaDaDati(nuovi, oggi);
  const scoperte = aggiornaScoperte(
    aggiornaScoperte(dati.scoperte, dati.formaIniziale, prima.storico),
    nuovi.formaIniziale,
    dopo.storico,
  );
  return {
    dati: { ...nuovi, scoperte: [...scoperte] },
    formaPrima: prima.forma,
    formaDopo: dopo.forma,
    livelloPrima: prima.livello,
    livelloDopo: dopo.livello,
  };
}

export function modificaSessione(dati: Dati, sessione: Sessione, oggi: string): EsitoModifica {
  return applica(dati, oggi, {
    ...conInizioFino(dati, sessione.data),
    sessioni: dati.sessioni.map((s) => (s.id === sessione.id ? sessione : s)),
    catalogoEsercizi: aggiungiAlCatalogo(dati.catalogoEsercizi, sessione.esercizi?.map((e) => e.nome) ?? []),
  });
}

export function eliminaSessione(dati: Dati, id: string, oggi: string): EsitoModifica {
  return applica(dati, oggi, { ...dati, sessioni: dati.sessioni.filter((s) => s.id !== id) });
}

/** Il nuovo obiettivo vale da oggi; uno già cambiato oggi viene sostituito. */
/**
 * Nuovo obiettivo da oggi. Con `fino` vale fino a quel giorno compreso, poi torna da solo
 * l'obiettivo abituale (es. corsa a 0 per un infortunio). Un nuovo cambio sostituisce
 * quelli già programmati per i giorni dopo.
 */
export function cambiaObiettivo(dati: Dati, nuovo: Pick<Obiettivo, 'corsa' | 'palestra'>, oggi: string, fino?: string): Dati {
  const abituale = obiettivoAbituale(dati, oggi);
  const obiettivi = [...dati.obiettivi.filter((o) => o.da < oggi), { da: oggi, corsa: nuovo.corsa, palestra: nuovo.palestra }];
  if (fino && fino >= oggi) obiettivi.push({ da: aggiungiGiorni(fino, 1), corsa: abituale.corsa, palestra: abituale.palestra });
  return { ...dati, obiettivi };
}

/** L'obiettivo che vale dopo un eventuale periodo temporaneo: l'ultimo programmato. */
export function obiettivoAbituale(dati: Pick<Dati, 'obiettivi'>, oggi: string): Obiettivo {
  const futuro = [...dati.obiettivi].filter((o) => o.da > oggi).sort((a, b) => a.da.localeCompare(b.da)).at(-1);
  return futuro ?? obiettivoAl(dati, oggi);
}

/** Se c'è un obiettivo temporaneo in corso: fino a quando, e cosa torna dopo. */
export function periodoTemporaneo(dati: Pick<Dati, 'obiettivi'>, oggi: string): { fino: string; poi: Obiettivo } | null {
  const prossimo = [...dati.obiettivi].filter((o) => o.da > oggi).sort((a, b) => a.da.localeCompare(b.da))[0];
  return prossimo ? { fino: aggiungiGiorni(prossimo.da, -1), poi: obiettivoAbituale(dati, oggi) } : null;
}

/**
 * Ricomincia da zero: via allenamenti, esercizi salvati e album; il coniglio riparte oggi
 * dallo stato iniziale. Resta solo l'obiettivo di oggi.
 */
export function ricomincia(dati: Dati, oggi: string): Dati {
  const d = datiIniziali(oggi, obiettivoAl(dati, oggi));
  // un obiettivo temporaneo in corso resta, con il suo ritorno
  return { ...d, obiettivi: [...d.obiettivi, ...dati.obiettivi.filter((o) => o.da > oggi)] };
}
