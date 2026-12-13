import type { ReactNode } from 'react';
import { Casa, Elenco, Grafico, Griglia, Ingranaggio } from './icone';
import './navigazione.css';

export type Scheda = 'home' | 'storico' | 'statistiche' | 'album' | 'impostazioni';

const SCHEDE: { id: Scheda; nome: string; icona: ReactNode }[] = [
  { id: 'home', nome: 'Home', icona: <Casa /> },
  { id: 'storico', nome: 'Storico', icona: <Elenco /> },
  { id: 'statistiche', nome: 'Statistiche', icona: <Grafico /> },
  { id: 'album', nome: 'Album', icona: <Griglia /> },
  { id: 'impostazioni', nome: 'Impostazioni', icona: <Ingranaggio /> },
];

/** Barra fissa in basso: la Home è sempre a un tocco. */
export function Navigazione({ attiva, onVai }: { attiva: Scheda | null; onVai: (s: Scheda) => void }) {
  return (
    <nav className="navigazione" aria-label="Schermate">
      {SCHEDE.map((s) => (
        <button
          key={s.id}
          type="button"
          className="navigazione__voce"
          aria-current={attiva === s.id ? 'page' : undefined}
          onClick={() => onVai(s.id)}
        >
          {s.icona}
          <span>{s.nome}</span>
        </button>
      ))}
    </nav>
  );
}
