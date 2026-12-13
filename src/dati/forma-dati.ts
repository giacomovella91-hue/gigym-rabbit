import { calcolaForma, type InputForma, type RisultatoForma } from '../modello/forma';
import { totale, type Dati } from './tipi';

/** I dati come li vuole il modello: per il coniglio conta il totale dei due obiettivi. */
export function ingressoModello(dati: Dati, oggi: string): InputForma {
  return {
    sessioni: dati.sessioni,
    obiettivi: dati.obiettivi.map((o) => ({ da: o.da, valore: totale(o) })),
    formaIniziale: dati.formaIniziale,
    dataInizio: dati.dataInizio,
    oggi,
  };
}

/** Forma e livello di oggi, ricalcolati dalle sessioni. */
export function formaDaDati(dati: Dati, oggi: string): RisultatoForma {
  return calcolaForma(ingressoModello(dati, oggi));
}

/**
 * Una sessione prima dell'inizio sposta l'inizio a quel giorno:
 * il coniglio parte da lì, con la forma iniziale.
 */
export function conInizioFino(dati: Dati, giorno: string): Dati {
  return giorno < dati.dataInizio ? { ...dati, dataInizio: giorno } : dati;
}
