import type { ReactNode } from 'react';
import { confrontoSettimane, corsaPerSettimana, progressiEsercizi, type ProgressoEsercizio, type Volta } from '../dati/progressi';
import { allenamentiPerSettimana, curvaForma, passoTesto, record } from '../dati/statistiche';
import type { Dati } from '../dati/tipi';
import type { RisultatoForma } from '../modello/forma';
import { GraficoForma, GraficoKm, GraficoSettimane } from '../ui/Grafici';
import { dataBreve } from '../util/data';
import { numeroTesto } from '../util/testi';
import './impostazioni.css';
import './statistiche.css';

interface Props {
  dati: Dati;
  oggi: string;
  forma: RisultatoForma;
}

const minTesto = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60}` : ''}`);
const kgTesto = (kg: number) => `${numeroTesto(kg)} kg`;
const voltaTesto = (v: Volta) => `${v.serie}×${v.ripetizioni}${v.kg ? ` · ${kgTesto(v.kg)}` : ''}`;
const giornoBreve = (d: string) => dataBreve(d).replace(/ \d{4}$/, '');

interface RigaConfronto {
  nome: string;
  questa: number | null;
  scorsa: number | null;
  testo: (v: number) => string;
  /** per il passo vince il valore più basso */
  menoEMeglio?: boolean;
}

function Confronto({ righe }: { righe: RigaConfronto[] }) {
  const visibili = righe.filter((r) => (r.questa ?? 0) > 0 || (r.scorsa ?? 0) > 0);
  if (visibili.length === 0) return <p className="testo-2">Ancora nessun allenamento.</p>;
  return (
    <table className="confronto">
      <thead>
        <tr>
          <th />
          <th className="etichetta">Questa</th>
          <th className="etichetta">Scorsa</th>
        </tr>
      </thead>
      <tbody>
        {visibili.map((r) => {
          const q = r.questa ?? 0;
          const s = r.scorsa ?? 0;
          const meglio = q > 0 && (s === 0 ? !r.menoEMeglio : r.menoEMeglio ? q < s : q > s);
          return (
            <tr key={r.nome}>
              <th scope="row">{r.nome}</th>
              <td className={meglio ? 'confronto__meglio' : undefined}>{r.questa ? r.testo(r.questa) : '–'}</td>
              <td>{r.scorsa ? r.testo(r.scorsa) : '–'}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function Esercizio({ p }: { p: ProgressoEsercizio }) {
  const ultima = p.volte.at(-1)!;
  const prima = p.volte[0];
  const conKg = p.volte.filter((v) => v.kg);
  const primoKg = conKg[0]?.kg;
  const ultimoKg = conKg.at(-1)?.kg;
  let andamento: ReactNode = `${p.volte.length} ${p.volte.length === 1 ? 'volta' : 'volte'}`;
  if (primoKg && ultimoKg && ultimoKg !== primoKg && conKg.length > 1) {
    const d = ultimoKg - primoKg;
    andamento = (
      <>
        {andamento} · <span className={d > 0 ? 'esercizi__su' : undefined}>{`${d > 0 ? '+' : '−'}${kgTesto(Math.abs(d))}`}</span>
        {` dal ${giornoBreve(conKg[0].data)}`}
      </>
    );
  } else if (p.volte.length > 1 && ultima.serie * ultima.ripetizioni !== prima.serie * prima.ripetizioni && !ultimoKg) {
    andamento = `${andamento} · prima ${prima.serie}×${prima.ripetizioni}`;
  }
  return (
    <details className="esercizi__voce">
      <summary>
        <span className="esercizi__nome">{p.nome}</span>
        <span className="esercizi__ultima">{voltaTesto(ultima)}</span>
        <span className="esercizi__andamento">{andamento}</span>
        <span className="esercizi__record">
          {p.record && conKg.length > 1 ? `Record ${kgTesto(p.record.kg)}` : ''}
        </span>
      </summary>
      <ol className="esercizi__storia">
        {[...p.volte].reverse().map((v, i) => (
          <li key={i}>
            <span>{giornoBreve(v.data)}</span>
            <span className={p.record && v.kg === p.record.kg && v.data === p.record.data ? 'esercizi__su' : undefined}>
              {voltaTesto(v)}
            </span>
          </li>
        ))}
      </ol>
    </details>
  );
}

export function Statistiche({ dati, oggi, forma }: Props) {
  const curva = curvaForma(forma.storico, oggi);
  const giorniAllenati = new Set(dati.sessioni.map((s) => s.data));
  const settimane = allenamentiPerSettimana(dati, oggi);
  const { passo, distanza } = record(dati.sessioni);
  const { questa, scorsa } = confrontoSettimane(dati.sessioni, oggi);
  const corsa = corsaPerSettimana(dati.sessioni, dati.dataInizio, oggi);
  const esercizi = progressiEsercizi(dati.sessioni);

  return (
    <main className="schermata">
      <header className="testata-secondaria">
        <h1>Statistiche</h1>
      </header>

      <section className="card statistiche__sezione" aria-labelledby="t-confronto">
        <h2 id="t-confronto" className="etichetta">Settimana · rispetto alla scorsa</h2>
        <Confronto
          righe={[
            { nome: 'Corsa', questa: questa.corsa.km, scorsa: scorsa.corsa.km, testo: (v) => `${numeroTesto(v)} km` },
            { nome: 'Passo', questa: questa.corsa.passo, scorsa: scorsa.corsa.passo, testo: (v) => passoTesto(v).replace(' /km', ''), menoEMeglio: true },
            { nome: 'Tempo corsa', questa: questa.corsa.min, scorsa: scorsa.corsa.min, testo: minTesto },
            { nome: 'Palestra', questa: questa.palestra.volte, scorsa: scorsa.palestra.volte, testo: (v) => `${v} ${v === 1 ? 'volta' : 'volte'}` },
            { nome: 'Tempo palestra', questa: questa.palestra.min, scorsa: scorsa.palestra.min, testo: minTesto },
          ]}
        />
      </section>

      {corsa.some((w) => w.km > 0) && (
        <section className="card statistiche__sezione" aria-labelledby="t-corsa">
          <h2 id="t-corsa" className="etichetta">Corsa · km a settimana</h2>
          <GraficoKm settimane={corsa} />
          <div className="legenda etichetta">
            <span><i style={{ background: 'var(--argento)' }} /> Km</span>
            <span><i style={{ background: 'var(--oro)', height: 2 }} /> Passo medio</span>
          </div>
          {(passo || distanza) && (
            <ul className="record">
              {passo && (
                <li>
                  <span>Passo migliore</span>
                  <span className="record__valore">{passoTesto(passo.valore)}</span>
                  <span className="record__data">{dataBreve(passo.data)} · {numeroTesto(passo.km)} km</span>
                </li>
              )}
              {distanza && (
                <li>
                  <span>Corsa più lunga</span>
                  <span className="record__valore">{numeroTesto(distanza.valore)} km</span>
                  <span className="record__data">{dataBreve(distanza.data)}</span>
                </li>
              )}
            </ul>
          )}
        </section>
      )}

      {esercizi.length > 0 && (
        <section className="card statistiche__sezione" aria-labelledby="t-esercizi">
          <h2 id="t-esercizi" className="etichetta">Esercizi</h2>
          <div className="esercizi">
            {esercizi.map((p) => (
              <Esercizio key={p.nome} p={p} />
            ))}
          </div>
        </section>
      )}

      <section className="card statistiche__sezione" aria-labelledby="t-settimane">
        <h2 id="t-settimane" className="etichetta">Allenamenti · obiettivo</h2>
        <GraficoSettimane settimane={settimane} />
        <div className="legenda etichetta">
          <span><i style={{ background: 'var(--argento)' }} /> Corsa</span>
          <span><i style={{ background: 'var(--oro)' }} /> Palestra</span>
          <span><i style={{ background: 'var(--testo)', height: 2 }} /> Obiettivo</span>
        </div>
      </section>

      <section className="card statistiche__sezione" aria-labelledby="t-curva">
        <h2 id="t-curva" className="etichetta">Forma · 12 settimane</h2>
        <GraficoForma punti={curva} giorniAllenati={giorniAllenati} livello={forma.livello} />
        {curva.length >= 2 && (
          <div className="legenda etichetta">
            <span><i style={{ background: 'var(--oro)' }} /> Allenamento</span>
          </div>
        )}
      </section>
    </main>
  );
}
