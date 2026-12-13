import { effettoSessione, type EffettoSessione } from '../modello/forma';
import { aggiornaScoperte, statiNuovi } from './album';
import { conInizioFino, formaDaDati, ingressoModello } from './forma-dati';
import { aggiungiAlCatalogo } from './sessioni';
import type { Dati, Sessione } from './tipi';

export interface EsitoRegistrazione {
  dati: Dati;
  effetto: EffettoSessione;
  /** Livelli entrati nell'album con questa sessione, in ordine crescente. */
  statiSbloccati: number[];
  sessione: Sessione;
}

/** Aggiunge una sessione: nuovi dati, effetto sulla forma e stati sbloccati. */
export function registraSessione(datiAttuali: Dati, sessione: Sessione, oggi: string): EsitoRegistrazione {
  const dati = conInizioFino(datiAttuali, sessione.data);
  const effetto = effettoSessione(ingressoModello(dati, oggi), sessione);
  const conSessione: Dati = {
    ...dati,
    sessioni: [...dati.sessioni, sessione],
    catalogoEsercizi: aggiungiAlCatalogo(dati.catalogoEsercizi, sessione.esercizi?.map((e) => e.nome) ?? []),
  };
  // L'album prima: già aggiornato con lo storico di oggi senza la nuova sessione.
  const albumPrima = aggiornaScoperte(dati.scoperte, dati.formaIniziale, formaDaDati(dati, oggi).storico);
  const albumDopo = aggiornaScoperte(albumPrima, dati.formaIniziale, formaDaDati(conSessione, oggi).storico);
  return {
    dati: { ...conSessione, scoperte: [...albumDopo] },
    effetto,
    statiSbloccati: statiNuovi(albumPrima, albumDopo).sort((a, b) => a - b),
    sessione,
  };
}
