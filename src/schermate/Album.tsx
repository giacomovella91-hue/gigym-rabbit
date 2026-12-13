import { useEffect, useRef, useState } from 'react';
import { Coniglio } from '../coniglio/Coniglio';
import { STATI } from '../coniglio/stati';
import type { Scoperta } from '../dati/tipi';
import { Indietro } from '../ui/icone';
import { dataBreve } from '../util/data';
import './album.css';
import './impostazioni.css';

interface Props {
  scoperte: readonly Scoperta[];
  livelloAttuale: number;
  onIndietro: () => void;
}

export function Album({ scoperte, livelloAttuale, onIndietro }: Props) {
  const [aperto, setAperto] = useState<number | null>(null);
  const chiudi = useRef<HTMLButtonElement>(null);
  const perLivello = new Map(scoperte.map((s) => [s.livello, s.data]));

  useEffect(() => {
    if (aperto === null) return;
    chiudi.current?.focus();
    const tasto = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAperto(null);
    };
    window.addEventListener('keydown', tasto);
    return () => {
      window.removeEventListener('keydown', tasto);
    };
  }, [aperto]);

  const dettaglio = aperto !== null ? STATI[aperto - 1] : null;

  return (
    <main className="schermata">
      <header className="testata-secondaria">
        <button className="pulsante-icona" type="button" onClick={onIndietro} aria-label="Torna alle statistiche">
          <Indietro />
        </button>
        <h1>Album</h1>
        <span className="etichetta" style={{ marginLeft: 'auto' }}>
          {scoperte.length} / 20
        </span>
      </header>

      <p className="testo-2">
        Ogni stato raggiunto resta qui, anche se poi il coniglio scende. Quelli ancora da scoprire si vedono solo come
        sagoma.
      </p>

      <ul className="album__griglia">
        {STATI.map((s, i) => {
          const data = perLivello.get(s.livello);
          const ritardo = { animationDelay: `${i * 35}ms` };
          const classi = `album__casella${s.livello === livelloAttuale ? ' album__casella--attuale' : ''}`;
          return (
            <li key={s.livello}>
              {data ? (
                <button type="button" className={classi} style={ritardo} onClick={() => setAperto(s.livello)}>
                  <Coniglio livello={s.livello} lato={64} animazione="nessuna" />
                  <span className="album__nome">{s.nome}</span>
                  <span className="album__data">{dataBreve(data).replace(/ \d{4}$/, '')}</span>
                </button>
              ) : (
                <div className={classi} style={ritardo} aria-label={`Stato ${s.livello}: da scoprire`}>
                  <Coniglio livello={s.livello} lato={64} sagoma animazione="nessuna" />
                  <span className="album__nome testo-3">???</span>
                  <span className="album__numero">{s.livello}</span>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {dettaglio && (
        <div className="dettaglio" role="dialog" aria-modal="true" aria-labelledby="t-dettaglio" onClick={() => setAperto(null)}>
          <section className="card dettaglio__card anim-comparsa" onClick={(e) => e.stopPropagation()}>
            <span className="etichetta">
              Stato {dettaglio.livello} / 20
            </span>
            <Coniglio livello={dettaglio.livello} lato={192} />
            <h2 id="t-dettaglio">{dettaglio.nome}</h2>
            <p className="testo-2">{dettaglio.descrizione}</p>
            <dl className="righe" style={{ width: '100%' }}>
              <dt>Forma</dt>
              <dd>
                {dettaglio.formaDa}–{dettaglio.formaA}
              </dd>
              <dt>Scoperto il</dt>
              <dd>{dataBreve(perLivello.get(dettaglio.livello)!)}</dd>
            </dl>
            <button ref={chiudi} className="pulsante-secondario" type="button" onClick={() => setAperto(null)}>
              Chiudi
            </button>
          </section>
        </div>
      )}
    </main>
  );
}
