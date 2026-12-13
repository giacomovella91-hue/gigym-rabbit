import { PannelloConiglio } from '../coniglio/Coniglio';
import { stato as statoConiglio } from '../coniglio/stati';
import type { RisultatoForma } from '../modello/forma';
import { Ingranaggio } from '../ui/icone';
import { dataLunga } from '../util/data';
import './home.css';

interface Props {
  forma: RisultatoForma;
  onImpostazioni: () => void;
}

export function Home({ forma, onImpostazioni }: Props) {
  const s = statoConiglio(forma.livello);
  return (
    <main className="schermata">
      <header className="home__testata">
        <div className="home__titolo">
          <span className="marchio">
            GIGYM <span className="marchio__accento">RABBIT</span>
          </span>
          <span className="etichetta">{dataLunga()}</span>
        </div>
        <button className="pulsante-icona" type="button" onClick={onImpostazioni} aria-label="Impostazioni">
          <Ingranaggio />
        </button>
      </header>

      <PannelloConiglio livello={forma.livello} forma={forma.forma} />

      <div className="home__stato">
        <h1>{s.nome}</h1>
        <p>{s.descrizione}</p>
      </div>

      <div className="home__piede">
        {/* La registrazione arriva nella fase 4 */}
        <button className="pulsante-principale" type="button" disabled>
          Registra allenamento
        </button>
      </div>
    </main>
  );
}
