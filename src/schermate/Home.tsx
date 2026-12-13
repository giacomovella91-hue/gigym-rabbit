import { useEffect, useState } from 'react';
import { PannelloConiglio } from '../coniglio/Coniglio';
import { stato as statoConiglio } from '../coniglio/stati';
import { settimanaCorrente } from '../dati/sessioni';
import type { Dati } from '../dati/tipi';
import { confronta, leggiVista, salvaVista } from '../dati/vista';
import type { RisultatoForma } from '../modello/forma';
import { BarraStati } from '../ui/BarraStati';
import { Ingranaggio } from '../ui/icone';
import { useConteggio, useMenoMovimento } from '../ui/movimento';
import { Settimana } from '../ui/Settimana';
import { dataLunga, daGiornoLocale } from '../util/data';
import './home.css';

interface Props {
  dati: Dati;
  oggi: string;
  forma: RisultatoForma;
  /** Giorno di una sessione appena salvata: la sua casella fa uno scatto. */
  appenaSalvata: string | null;
  onImpostazioni: () => void;
  onRegistra: () => void;
  onStatistiche: () => void;
}

const CHIAVE_SUGGERIMENTO = 'gigym-rabbit:statistiche-aperte';
const suggerimentoVisto = () => {
  try {
    return localStorage.getItem(CHIAVE_SUGGERIMENTO) === '1';
  } catch {
    return true;
  }
};

export function Home({ dati, oggi, forma, appenaSalvata, onImpostazioni, onRegistra, onStatistiche }: Props) {
  const s = statoConiglio(forma.livello);
  const settimana = settimanaCorrente(dati, oggi);
  const menoMovimento = useMenoMovimento();

  // Cosa è cambiato dall'ultima volta che ha visto la Home (solo se la forma è scesa).
  const [confronto, setConfronto] = useState(() => confronta(leggiVista(), forma, dati.sessioni, oggi));
  useEffect(() => {
    // anche a app aperta, se cambia il giorno
    setConfronto((c) => confronta(leggiVista(), forma, dati.sessioni, oggi) ?? c);
    salvaVista({ data: oggi, forma: forma.forma, livello: forma.livello });
  }, [forma, oggi, dati.sessioni]);

  const formaMostrata = useConteggio(confronto?.formaPrima ?? forma.forma, forma.forma, true, 1200, menoMovimento);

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

      <PannelloConiglio
        livello={forma.livello}
        forma={formaMostrata}
        suggerimento={!suggerimentoVisto()}
        onPancia={() => {
          try {
            localStorage.setItem(CHIAVE_SUGGERIMENTO, '1');
          } catch {
            // niente
          }
          onStatistiche();
        }}
      />

      <div className="home__stato">
        <h1>{s.nome}</h1>
        <p>{s.descrizione}</p>
      </div>

      <BarraStati
        livello={forma.livello}
        forma={forma.forma}
        formaDa={confronto && !menoMovimento ? confronto.formaPrima : undefined}
        prossimaSoglia={forma.prossimaSoglia}
      />

      {confronto && (
        <section className="card home__confronto anim-comparsa" role="status">
          <p>{confronto.righe[0]}</p>
          <p className="testo-2">{confronto.righe.slice(1).join(' ')}</p>
        </section>
      )}

      <Settimana
        giorni={settimana.giorni}
        oggi={oggi}
        fatte={settimana.fatte}
        obiettivo={settimana.obiettivo}
        appena={appenaSalvata}
      />

      <div className="home__piede">
        <button className="pulsante-principale" type="button" onClick={onRegistra}>
          Registra allenamento
        </button>
      </div>
    </main>
  );
}
