import { useEffect, useState } from 'react';
import { avanzamento } from './avanzamento';
import './componenti.css';

interface Props {
  livello: number;
  forma: number;
  prossimaSoglia: number | null;
  /** Se c'è, la linea parte da questa forma e si riempie fino a `forma`. */
  formaDa?: number;
  /** Testo a destra, es. "Mancano 2 punti". */
  nota?: string;
  /** Segmento da far scattare, es. lo stato appena raggiunto. */
  evidenzia?: number;
}

export function BarraStati({ livello, forma, prossimaSoglia, formaDa, nota, evidenzia }: Props) {
  const fine = avanzamento(forma, livello);
  const [larghezza, setLarghezza] = useState(formaDa === undefined ? fine : avanzamento(formaDa, livello));
  useEffect(() => {
    const t = requestAnimationFrame(() => setLarghezza(fine));
    return () => cancelAnimationFrame(t);
  }, [fine]);

  return (
    <div className="barra-stati">
      <div className="barra-stati__segmenti" role="img" aria-label={`Stato ${livello} di 20`}>
        {Array.from({ length: 20 }, (_, i) => {
          const n = i + 1;
          const classi = ['barra-stati__segmento'];
          if (n === livello) classi.push('barra-stati__segmento--attuale');
          else if (n < livello) classi.push('barra-stati__segmento--pieno');
          if (n === evidenzia) classi.push('anim-scatto');
          return <span key={i} className={classi.join(' ')} />;
        })}
      </div>
      {prossimaSoglia !== null && (
        <div
          className="barra-stati__avanzamento"
          role="progressbar"
          aria-label="Verso il prossimo stato"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(fine * 100)}
        >
          <span style={{ width: `${larghezza * 100}%` }} />
        </div>
      )}
      <div className="barra-stati__testo">
        {prossimaSoglia === null ? (
          <span className="etichetta">Stato massimo</span>
        ) : (
          <span className="etichetta">
            Prossimo stato a <span className="numero">{prossimaSoglia}</span>
          </span>
        )}
        {nota && <span className="etichetta">{nota}</span>}
      </div>
    </div>
  );
}
