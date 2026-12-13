export type Tipo = 'pesi' | 'corsa' | 'yoga' | 'corsi';

export const TIPI: readonly Tipo[] = ['pesi', 'corsa', 'yoga', 'corsi'];

export interface Esercizio {
  nome: string;
  serie: number;
  ripetizioni: number;
  kg?: number;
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

export interface Dati {
  versione: 1;
  dataInizio: string;
  formaIniziale: number;
  obiettivi: { da: string; valore: number }[];
  sessioni: Sessione[];
  catalogoEsercizi: string[]; // nomi creati da lei, per ricompilare
  scoperte: Scoperta[]; // album: una volta scoperto, resta
}

export const FORMA_INIZIALE = 30;
export const OBIETTIVO_PREDEFINITO = 3;

export function datiIniziali(oggi: string, obiettivo: number = OBIETTIVO_PREDEFINITO): Dati {
  return {
    versione: 1,
    dataInizio: oggi,
    formaIniziale: FORMA_INIZIALE,
    obiettivi: [{ da: oggi, valore: obiettivo }],
    sessioni: [],
    catalogoEsercizi: [],
    scoperte: [],
  };
}

export const NOMI_TIPO: Record<Tipo, string> = {
  pesi: 'Pesi',
  corsa: 'Corsa',
  yoga: 'Yoga/Pilates',
  corsi: 'Corsi',
};
