import { aggiornaScoperte } from './album';
import { conInizioFino, formaDaDati } from './forma-dati';
import { aggiungiAlCatalogo } from './sessioni';
import type { Dati, Obiettivo, Sessione } from './tipi';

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
export function cambiaObiettivo(dati: Dati, nuovo: Pick<Obiettivo, 'corsa' | 'palestra'>, oggi: string): Dati {
  return {
    ...dati,
    obiettivi: [...dati.obiettivi.filter((o) => o.da !== oggi), { da: oggi, corsa: nuovo.corsa, palestra: nuovo.palestra }],
  };
}
