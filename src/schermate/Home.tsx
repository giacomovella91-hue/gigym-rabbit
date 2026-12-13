import { PannelloConiglio } from '../coniglio/Coniglio';
import { stato as statoConiglio } from '../coniglio/stati';
import { settimanaCorrente } from '../dati/sessioni';
import type { Dati } from '../dati/tipi';
import type { RisultatoForma } from '../modello/forma';
import { BarraStati } from '../ui/BarraStati';
import { Ingranaggio } from '../ui/icone';
import { Settimana } from '../ui/Settimana';
import { dataLunga, daGiornoLocale } from '../util/data';
import './home.css';

interface Props {
  dati: Dati;
  oggi: string;
  forma: RisultatoForma;
  onImpostazioni: () => void;
  onRegistra: () => void;
}

export function Home({ dati, oggi, forma, onImpostazioni, onRegistra }: Props) {
  const s = statoConiglio(forma.livello);
  const settimana = settimanaCorrente(dati, oggi);
  return (
    <main className="schermata">
      <header className="home__testata">
        <div className="home__titolo">
          <span className="marchio">
            GIGYM <span className="marchio__accento">RABBIT</span>
          </span>
          <span className="etichetta">{dataLunga(daGiornoLocale(oggi))}</span>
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

      <BarraStati livello={forma.livello} prossimaSoglia={forma.prossimaSoglia} />

      <Settimana giorni={settimana.giorni} oggi={oggi} fatte={settimana.fatte} obiettivo={settimana.obiettivo} />

      <div className="home__piede">
        <button className="pulsante-principale" type="button" onClick={onRegistra}>
          Registra allenamento
        </button>
      </div>
    </main>
  );
}
