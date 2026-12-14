import { OBIETTIVO_MAX, totale, type Categoria } from '../dati/tipi';
import './componenti.css';

export interface Valori {
  corsa: number;
  palestra: number;
}

const VOCI: { categoria: Categoria; nome: string; sotto: string }[] = [
  { categoria: 'corsa', nome: 'Corsa', sotto: '' },
  { categoria: 'palestra', nome: 'Palestra', sotto: 'Pesi, cardio, yoga, corsi' },
];

/** Due contatori, corsa e palestra, a settimana. Il totale non scende sotto 1. */
export function SceltaObiettivo({ valori, onCambia }: { valori: Valori; onCambia: (v: Valori) => void }) {
  return (
    <div className="obiettivo">
      {VOCI.map(({ categoria, nome, sotto }) => {
        const n = valori[categoria];
        const cambia = (d: number) => onCambia({ ...valori, [categoria]: n + d });
        return (
          <div key={categoria} className="obiettivo__riga">
            <div className="obiettivo__nome">
              <span>{nome}</span>
              {sotto && <span className="testo-3">{sotto}</span>}
            </div>
            <button
              type="button"
              className="scelta passi__segno"
              aria-label={`${nome}: uno in meno`}
              disabled={n <= 0 || totale(valori) <= 1}
              onClick={() => cambia(-1)}
            >
              −
            </button>
            <output className="passi__valore" aria-live="polite" aria-label={`${nome}: ${n} a settimana`}>
              {n}
            </output>
            <button
              type="button"
              className="scelta passi__segno"
              aria-label={`${nome}: uno in più`}
              disabled={n >= OBIETTIVO_MAX}
              onClick={() => cambia(1)}
            >
              +
            </button>
          </div>
        );
      })}
    </div>
  );
}
