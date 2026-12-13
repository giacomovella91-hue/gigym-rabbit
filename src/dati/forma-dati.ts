import { calcolaForma, type RisultatoForma } from '../modello/forma';
import type { Dati } from './tipi';

/** Forma e livello di oggi, ricalcolati dalle sessioni. */
export function formaDaDati(dati: Dati, oggi: string): RisultatoForma {
  return calcolaForma({
    sessioni: dati.sessioni,
    obiettivi: dati.obiettivi,
    formaIniziale: dati.formaIniziale,
    dataInizio: dati.dataInizio,
    oggi,
  });
}
