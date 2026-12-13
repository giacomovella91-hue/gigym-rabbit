import { PannelloConiglio } from '../coniglio/Coniglio';
import { stato } from '../coniglio/stati';
import { dataLunga } from '../util/data';
import './home.css';

interface Props {
  installata: boolean;
  prontaOffline: boolean;
}

// Fase 1: la Home mostra lo stato di partenza (forma 30, stato 7).
// Il modello di forma e i dati arrivano nelle fasi 2 e 3.
const FORMA_INIZIALE = 30;
const LIVELLO_INIZIALE = 7;

export function Home({ installata, prontaOffline }: Props) {
  const s = stato(LIVELLO_INIZIALE);
  return (
    <main className="home">
      <header className="home__testata">
        <span className="marchio">
          GIGYM <span className="marchio__accento">RABBIT</span>
        </span>
        <span className="etichetta">{dataLunga()}</span>
      </header>

      <PannelloConiglio livello={LIVELLO_INIZIALE} forma={FORMA_INIZIALE} />

      <div className="home__stato">
        <h1>{s.nome}</h1>
        <p>{s.descrizione}</p>
      </div>

      <div className="home__piede">
        <button className="pulsante-principale" type="button" disabled>
          Registra allenamento
        </button>
        <p className="etichetta home__diagnostica">
          v0.1 · {installata ? 'App installata' : 'Nel browser'} · {prontaOffline ? 'Pronta offline' : 'Non ancora offline'}
        </p>
      </div>
    </main>
  );
}
