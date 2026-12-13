import './componenti.css';

interface Props {
  livello: number;
  prossimaSoglia: number | null;
  /** Testo a destra, es. "Mancano 2 punti". Senza, mostra la soglia. */
  nota?: string;
}

export function BarraStati({ livello, prossimaSoglia, nota }: Props) {
  return (
    <div className="barra-stati">
      <div className="barra-stati__segmenti" role="img" aria-label={`Stato ${livello} di 20`}>
        {Array.from({ length: 20 }, (_, i) => (
          <span
            key={i}
            className={`barra-stati__segmento${
              i + 1 === livello ? ' barra-stati__segmento--attuale' : i + 1 < livello ? ' barra-stati__segmento--pieno' : ''
            }`}
          />
        ))}
      </div>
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
