import { useState } from 'react';
import { sessioniRecenti } from '../dati/statistiche';
import { NOMI_TIPO, type Dati, type Sessione } from '../dati/tipi';
import { dataBreve } from '../util/data';
import { aggiungiGiorni, lunediDi } from '../util/giorni';
import { numeroTesto } from '../util/testi';
import './impostazioni.css';
import './statistiche.css';

interface Props {
  dati: Dati;
  oggi: string;
  /** Una riga dopo una modifica o un'eliminazione. */
  avviso: string | null;
  onModifica: (s: Sessione) => void;
}

const SETTIMANE = 8;
const giorniTesto = (n: number) => (n === 1 ? '1 giorno' : `${n} giorni`);
const giornoBreve = (d: string) => dataBreve(d).replace(/ \d{4}$/, '');

/** Tutti gli allenamenti, dal più recente, divisi per settimana. Toccandone uno si modifica. */
export function Storico({ dati, oggi, avviso, onModifica }: Props) {
  const [quante, setQuante] = useState(SETTIMANE);
  const questa = lunediDi(oggi);
  const gruppi: { lunedi: string; sessioni: Sessione[] }[] = [];
  for (const s of sessioniRecenti(dati.sessioni)) {
    const l = lunediDi(s.data);
    const g = gruppi.at(-1);
    if (g && g.lunedi === l) g.sessioni.push(s);
    else gruppi.push({ lunedi: l, sessioni: [s] });
  }
  const titolo = (l: string) =>
    l === questa
      ? 'Questa settimana'
      : l === aggiungiGiorni(questa, -7)
        ? 'Settimana scorsa'
        : `${giornoBreve(l)} – ${giornoBreve(aggiungiGiorni(l, 6))}`;

  return (
    <main className="schermata">
      <header className="testata-secondaria">
        <h1>Storico</h1>
      </header>

      {avviso && (
        <p className="card storico__avviso anim-comparsa" role="status">
          {avviso}
        </p>
      )}

      {gruppi.length === 0 ? (
        <p className="testo-2">Ancora nessun allenamento.</p>
      ) : (
        gruppi.slice(0, quante).map((g) => (
          <section key={g.lunedi} className="card statistiche__sezione" aria-label={titolo(g.lunedi)}>
            <h2 className="etichetta storico__titolo">
              <span>{titolo(g.lunedi)}</span>
              <span>{giorniTesto(new Set(g.sessioni.map((s) => s.data)).size)}</span>
            </h2>
            <ul className="sessioni">
              {g.sessioni.map((s) => (
                <li key={s.id}>
                  <button type="button" className="sessione" onClick={() => onModifica(s)} aria-label={`${NOMI_TIPO[s.tipo]}, ${dataBreve(s.data)}: modifica`}>
                    <span className="sessione__titolo">{NOMI_TIPO[s.tipo]}</span>
                    <span className="sessione__dati">
                      {`${s.durataMin} min`}
                      {s.distanzaKm ? ` · ${numeroTesto(s.distanzaKm)} km` : ''}
                    </span>
                    <span className="sessione__freccia" aria-hidden="true">›</span>
                    <span className="sessione__data">{s.data === oggi ? 'Oggi' : giornoBreve(s.data)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
      {gruppi.length > quante && (
        <button className="pulsante-secondario" type="button" onClick={() => setQuante((q) => q + SETTIMANE)}>
          Settimane precedenti
        </button>
      )}
    </main>
  );
}
