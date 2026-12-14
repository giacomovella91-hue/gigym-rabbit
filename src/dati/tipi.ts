export type Tipo = 'pesi' | 'corsa' | 'cardio' | 'yoga' | 'corsi';

export const TIPI: readonly Tipo[] = ['pesi', 'corsa', 'cardio', 'yoga', 'corsi'];

export interface Esercizio {
  nome: string;
  serie: number;
  ripetizioni: number;
  kg?: number; // facoltativi: carico usato
}

export interface Sessione {
  id: string;
  data: string; // 'YYYY-MM-DD', giorno locale dell'utente
  tipo: Tipo;
  durataMin: number;
  fatica: number; // 1..10
  distanzaKm?: number; // solo corsa, facoltativa
  esercizi?: Esercizio[]; // solo pesi
  note?: string;
  creataIl: string; // ISO timestamp
}

export interface Scoperta {
  livello: number;
  data: string;
}

/** Obiettivo settimanale, diviso tra corsa e palestra (pesi, cardio, yoga, corsi). */
export interface Obiettivo {
  da: string;
  corsa: number;
  palestra: number;
}

export type Categoria = 'corsa' | 'palestra';
export const categoria = (tipo: Tipo): Categoria => (tipo === 'corsa' ? 'corsa' : 'palestra');
/** Per il coniglio conta il totale. */
export const totale = (o: Pick<Obiettivo, 'corsa' | 'palestra'>) => o.corsa + o.palestra;

export interface Dati {
  versione: 2;
  dataInizio: string;
  formaIniziale: number;
  obiettivi: Obiettivo[];
  sessioni: Sessione[];
  catalogoEsercizi: string[]; // nomi creati da lei, per ricompilare
  scoperte: Scoperta[]; // album: una volta scoperto, resta
}

export const FORMA_INIZIALE = 30;
export const OBIETTIVO_PREDEFINITO = { corsa: 1, palestra: 2 } as const;
export const OBIETTIVO_MAX = 7; // per ciascuna delle due voci

export function datiIniziali(
  oggi: string,
  obiettivo: Pick<Obiettivo, 'corsa' | 'palestra'> = OBIETTIVO_PREDEFINITO,
): Dati {
  return {
    versione: 2,
    dataInizio: oggi,
    formaIniziale: FORMA_INIZIALE,
    obiettivi: [{ da: oggi, corsa: obiettivo.corsa, palestra: obiettivo.palestra }],
    sessioni: [],
    catalogoEsercizi: [],
    scoperte: [],
  };
}

export const NOMI_TIPO: Record<Tipo, string> = {
  pesi: 'Pesi',
  corsa: 'Corsa',
  cardio: 'Cardio',
  yoga: 'Yoga/Pilates',
  corsi: 'Corsi',
};
