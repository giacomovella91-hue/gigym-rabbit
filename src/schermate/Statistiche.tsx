import { allenamentiPerSettimana, curvaForma, passoTesto, record } from '../dati/statistiche';
import type { Dati } from '../dati/tipi';
import type { RisultatoForma } from '../modello/forma';
import { GraficoForma, GraficoSettimane } from '../ui/Grafici';
import { dataBreve } from '../util/data';
import { numeroTesto } from '../util/testi';
import './impostazioni.css';
import './statistiche.css';

interface Props {
  dati: Dati;
  oggi: string;
  forma: RisultatoForma;
}

export function Statistiche({ dati, oggi, forma }: Props) {
  const curva = curvaForma(forma.storico, oggi);
  const giorniAllenati = new Set(dati.sessioni.map((s) => s.data));
  const settimane = allenamentiPerSettimana(dati, oggi);
  const { passo, distanza } = record(dati.sessioni);

  return (
    <main className="schermata">
      <header className="testata-secondaria">
        <h1>Statistiche</h1>
      </header>


      <section className="card statistiche__sezione" aria-labelledby="t-curva">
        <h2 id="t-curva" className="etichetta">Forma · 12 settimane</h2>
        <GraficoForma punti={curva} giorniAllenati={giorniAllenati} livello={forma.livello} />
        {curva.length >= 2 && (
          <div className="legenda etichetta">
            <span><i style={{ background: 'var(--oro)' }} /> Allenamento</span>
          </div>
        )}
      </section>

      <section className="card statistiche__sezione" aria-labelledby="t-settimane">
        <h2 id="t-settimane" className="etichetta">Settimane</h2>
        <GraficoSettimane settimane={settimane} />
        <div className="legenda etichetta">
          <span><i style={{ background: 'var(--argento)' }} /> Corsa</span>
          <span><i style={{ background: 'var(--oro)' }} /> Palestra</span>
          <span><i style={{ background: 'var(--testo)', height: 2 }} /> Obiettivo</span>
        </div>
      </section>

      {(passo || distanza) && (
        <section className="card statistiche__sezione" aria-labelledby="t-record">
          <h2 id="t-record" className="etichetta">Record corsa</h2>
          <ul className="record">
            {passo && (
              <li>
                <span>Passo</span>
                <span className="record__valore">{passoTesto(passo.valore)}</span>
                <span className="record__data">{dataBreve(passo.data)}</span>
              </li>
            )}
            {distanza && (
              <li>
                <span>Distanza</span>
                <span className="record__valore">{numeroTesto(distanza.valore)} km</span>
                <span className="record__data">{dataBreve(distanza.data)}</span>
              </li>
            )}
          </ul>
        </section>
      )}

    </main>
  );
}
