import { useEffect, useRef, useState } from 'react';
import { allenamentiPerSettimana, curvaForma, passoTesto, perTipo, record, sessioniRecenti } from '../dati/statistiche';
import { NOMI_TIPO, type Dati, type Sessione } from '../dati/tipi';
import type { RisultatoForma } from '../modello/forma';
import { BarrePerTipo, GraficoForma, GraficoSettimane } from '../ui/Grafici';
import { Indietro } from '../ui/icone';
import { dataBreve } from '../util/data';
import { numeroTesto } from '../util/testi';
import './impostazioni.css';
import './statistiche.css';

interface Props {
  dati: Dati;
  oggi: string;
  forma: RisultatoForma;
  /** Esito di una modifica o di un'eliminazione appena fatta. */
  esito: string | null;
  onIndietro: () => void;
  onModifica: (s: Sessione) => void;
  onAlbum: () => void;
}

const PAGINA = 15;

export function Statistiche({ dati, oggi, forma, esito, onIndietro, onModifica, onAlbum }: Props) {
  const [quante, setQuante] = useState(PAGINA);
  const riquadroEsito = useRef<HTMLElement>(null);
  useEffect(() => {
    if (esito) riquadroEsito.current?.scrollIntoView({ block: 'center' });
  }, [esito]);

  const curva = curvaForma(forma.storico, oggi);
  const giorniAllenati = new Set(dati.sessioni.map((s) => s.data));
  const settimane = allenamentiPerSettimana(dati, oggi);
  const tipi = perTipo(dati.sessioni, oggi);
  const { kg, passo } = record(dati.sessioni);
  const recenti = sessioniRecenti(dati.sessioni);

  return (
    <main className="schermata">
      <header className="testata-secondaria">
        <button className="pulsante-icona" type="button" onClick={onIndietro} aria-label="Torna al coniglio">
          <Indietro />
        </button>
        <h1>Statistiche</h1>
      </header>

      {esito && (
        <section ref={riquadroEsito} className="card statistiche__esito anim-comparsa" role="status">
          <p>{esito}</p>
        </section>
      )}

      <section className="card statistiche__sezione" aria-labelledby="t-curva">
        <h2 id="t-curva" className="etichetta">Forma, ultime 12 settimane</h2>
        <GraficoForma punti={curva} giorniAllenati={giorniAllenati} livello={forma.livello} />
        {curva.length >= 2 && (
          <>
            <div className="legenda etichetta">
              <span><i style={{ background: 'var(--argento)', height: 2 }} /> Forma</span>
              <span><i style={{ background: 'var(--oro)' }} /> Allenamento</span>
              <span><i style={{ background: 'rgba(226,184,74,0.25)' }} /> Stato attuale</span>
            </div>
            <p className="testo-2" style={{ fontSize: 14 }}>
              Ogni allenamento fa salire la curva; nei giorni senza scende piano.
            </p>
          </>
        )}
      </section>

      <section className="card statistiche__sezione" aria-labelledby="t-settimane">
        <h2 id="t-settimane" className="etichetta">Allenamenti per settimana</h2>
        <GraficoSettimane settimane={settimane} />
        <div className="legenda etichetta">
          <span><i style={{ background: 'var(--oro)' }} /> Obiettivo raggiunto</span>
          <span><i style={{ background: 'var(--argento)' }} /> Sotto</span>
          <span><i style={{ background: 'var(--oro-chiaro)', height: 2 }} /> Obiettivo</span>
        </div>
      </section>

      <section className="card statistiche__sezione" aria-labelledby="t-tipi">
        <h2 id="t-tipi" className="etichetta">Per tipo, ultime 12 settimane</h2>
        <BarrePerTipo dati={tipi} />
      </section>

      <section className="card statistiche__sezione" aria-labelledby="t-record">
        <h2 id="t-record" className="etichetta">Record</h2>
        {kg.length === 0 && !passo ? (
          <p className="testo-2">Compariranno quando registri i kg degli esercizi o i km di una corsa.</p>
        ) : (
          <ul className="record">
            {passo && (
              <li>
                <span>Passo migliore nella corsa</span>
                <span className="record__valore">{passoTesto(passo.minPerKm)}</span>
                <span className="record__data">
                  {numeroTesto(passo.km)} km · {dataBreve(passo.data)}
                </span>
              </li>
            )}
            {kg.map((r) => (
              <li key={r.nome}>
                <span>{r.nome}</span>
                <span className="record__valore">{numeroTesto(r.kg)} kg</span>
                <span className="record__data">{dataBreve(r.data)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card statistiche__sezione" aria-labelledby="t-sessioni">
        <h2 id="t-sessioni" className="etichetta">Ultime sessioni</h2>
        {recenti.length === 0 ? (
          <p className="testo-2">Ancora nessun allenamento.</p>
        ) : (
          <>
            <ul className="sessioni">
              {recenti.slice(0, quante).map((s) => (
                <li key={s.id}>
                  <button type="button" className="sessione" onClick={() => onModifica(s)}>
                    <span className="sessione__titolo">{NOMI_TIPO[s.tipo]}</span>
                    <span className="sessione__dati">
                      {`${s.durataMin}\u00a0min · fatica\u00a0${s.fatica}`}
                      {s.distanzaKm ? ` · ${numeroTesto(s.distanzaKm)}\u00a0km` : ''}
                    </span>
                    <span className="sessione__freccia" aria-hidden="true">›</span>
                    <span className="sessione__data">{dataBreve(s.data)}</span>
                  </button>
                </li>
              ))}
            </ul>
            {recenti.length > quante && (
              <button className="pulsante-secondario" type="button" onClick={() => setQuante((q) => q + PAGINA)}>
                Mostra altre
              </button>
            )}
            <p className="testo-3" style={{ fontSize: 14 }}>Tocca una sessione per modificarla o eliminarla.</p>
          </>
        )}
      </section>

      <button className="pulsante-secondario" type="button" onClick={onAlbum}>
        Album · {dati.scoperte.length} / 20
      </button>
    </main>
  );
}
