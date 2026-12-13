import { useEffect, useState } from 'react';
import { Coniglio, PannelloConiglio } from '../coniglio/Coniglio';
import { stato as statoConiglio } from '../coniglio/stati';
import type { EsitoRegistrazione } from '../dati/registra';
import { obiettivoAl } from '../dati/sessioni';
import { NOMI_TIPO } from '../dati/tipi';
import { puntiPerSessione } from '../modello/forma';
import { BarraStati } from '../ui/BarraStati';
import { useConteggio, useMenoMovimento } from '../ui/movimento';
import { Pioggia } from '../ui/Pioggia';
import { tocco } from '../ui/tattile';
import { dataBreve } from '../util/data';
import { formaIntera, mancanoTesto, puntiTesto } from '../util/testi';
import './dopo.css';

interface Props {
  esito: EsitoRegistrazione;
  oggi: string;
  onTorna: () => void;
}

// salto → conta → (sagoma → flash →) rivela → fine
type Fase = 'salto' | 'conta' | 'sagoma' | 'flash' | 'rivela' | 'fine';

const ORDINE: Fase[] = ['salto', 'conta', 'sagoma', 'flash', 'rivela', 'fine'];
const dopoDi = (f: Fase, g: Fase) => ORDINE.indexOf(f) >= ORDINE.indexOf(g);

function sequenza(sblocco: boolean, cambioStato: boolean): [Fase, number][] {
  const s: [Fase, number][] = [['conta', 750]];
  if (sblocco) s.push(['sagoma', 1950], ['flash', 2850], ['rivela', 3100], ['fine', 3550]);
  else if (cambioStato) s.push(['rivela', 1950], ['fine', 2350]);
  else s.push(['fine', 1950]);
  return s;
}

export function Dopo({ esito, oggi, onTorna }: Props) {
  const { effetto, statiSbloccati, sessione, dati } = esito;
  const menoMovimento = useMenoMovimento();
  const [fase, setFase] = useState<Fase>(menoMovimento ? 'fine' : 'salto');

  const sblocco = statiSbloccati.length > 0;
  const cambioStato = effetto.livelloDopo !== effetto.livelloPrima;

  useEffect(() => {
    if (menoMovimento) return;
    const timer = sequenza(sblocco, cambioStato).map(([f, ms]) => setTimeout(() => setFase((x) => (dopoDi(x, f) ? x : f)), ms));
    return () => timer.forEach(clearTimeout);
  }, [sblocco, cambioStato, menoMovimento]);

  // Il tocco tattile allo sblocco: funziona solo se il sistema lo consente fuori da un gesto.
  useEffect(() => {
    if (fase === 'rivela' && sblocco) tocco();
  }, [fase, sblocco]);

  const finito = fase === 'fine';
  const contando = dopoDi(fase, 'conta');
  const delta = useConteggio(0, effetto.delta, contando, 900, finito);
  const formaMostrata = useConteggio(effetto.formaPrima, effetto.formaDopo, contando, 900, finito);

  const rivelato = dopoDi(fase, 'rivela');
  const livelloMostrato = rivelato ? effetto.livelloDopo : effetto.livelloPrima;
  const livello = effetto.livelloDopo;
  const prossimo = livello < 20 ? livello + 1 : null;
  const prossimoScoperto = prossimo !== null && dati.scoperte.some((s) => s.livello === prossimo);
  const sbloccato = sblocco ? statoConiglio(statiSbloccati[statiSbloccati.length - 1]) : null;
  const altriSbloccati = statiSbloccati.slice(0, -1).map((l) => statoConiglio(l).nome);
  const albumPrima = dati.scoperte.length - statiSbloccati.length;
  const album = useConteggio(albumPrima, dati.scoperte.length, finito, 400, menoMovimento);

  let coniglio;
  if (fase === 'sagoma' || fase === 'flash') {
    coniglio = <Coniglio livello={effetto.livelloDopo} sagoma animazione="nessuna" className="anim-lampeggio" />;
  } else if (fase === 'salto') {
    coniglio = <Coniglio livello={effetto.livelloPrima} className="anim-salto" />;
  } else if (fase === 'rivela') {
    coniglio = <Coniglio livello={effetto.livelloDopo} className="anim-comparsa" />;
  } else {
    coniglio = <Coniglio livello={livelloMostrato} />;
  }

  const obiettivo = obiettivoAl(dati, sessione.data);
  const spiegazione =
    effetto.delta === 0
      ? 'Questa sessione è salvata ma non aggiunge punti: ne contano al massimo 2 al giorno.'
      : sessione.data < oggi
        ? `Con obiettivo ${obiettivo} a settimana un allenamento vale ${puntiTesto(puntiPerSessione(obiettivo)).slice(1)} punti. Registrato per un giorno passato vale un po' meno, perché da allora la forma è già calata.`
        : `Con obiettivo ${obiettivo} a settimana ogni allenamento vale ${puntiTesto(puntiPerSessione(obiettivo)).slice(1)} punti. La forma cala un po' ogni giorno: allenarsi con regolarità la tiene alta.`;

  return (
    <main className="schermata" onClick={() => !finito && setFase('fine')}>
      <header className="dopo__testa">
        <span className="etichetta">Sessione salvata</span>
        <span className="etichetta">
          {NOMI_TIPO[sessione.tipo]} · {dataBreve(sessione.data)}
        </span>
      </header>

      <PannelloConiglio
        livello={livelloMostrato}
        forma={formaMostrata}
        coniglio={coniglio}
        classeForma={finito && !menoMovimento ? 'anim-scatto' : undefined}
      >
        {fase === 'salto' || fase === 'conta' ? <Pioggia /> : null}
        {fase === 'flash' && <div className="flash" />}
      </PannelloConiglio>

      <section className="card" aria-label="Punti guadagnati">
        <div className="dopo__punti">
          <span className="dopo__delta">{puntiTesto(delta)}</span>
          <span className="dopo__forma">
            FORMA {formaIntera(effetto.formaPrima)} → <strong>{formaIntera(formaMostrata)}</strong>
          </span>
        </div>
        <p className={`testo-2 ${finito ? 'anim-comparsa' : 'nascosto'}`}>{spiegazione}</p>
      </section>

      {sbloccato && (
        <section className={`card dopo__sblocco ${rivelato ? 'anim-comparsa' : 'nascosto'}`} role="status">
          <span className="etichetta">Nuovo stato sbloccato</span>
          <p>
            {sbloccato.nome} · {sbloccato.livello} / 20
          </p>
          {altriSbloccati.length > 0 && (
            <p className="testo-2" style={{ fontSize: 15, fontWeight: 400 }}>
              Anche: {altriSbloccati.join(', ')}.
            </p>
          )}
        </section>
      )}

      <section className={`card ${finito ? 'anim-comparsa' : 'nascosto'}`} aria-label="Prossimo stato">
        {prossimo === null ? (
          <p>Stato massimo raggiunto.</p>
        ) : (
          <div className="dopo__prossimo">
            <Coniglio livello={prossimo} lato={128} sagoma={!prossimoScoperto} animazione="nessuna" />
            <div className="dopo__prossimo-testo">
              <span className="etichetta">Prossimo stato</span>
              <strong>{prossimoScoperto ? statoConiglio(prossimo).nome : '???'}</strong>
            </div>
          </div>
        )}
        {finito && (
          <BarraStati
            livello={livello}
            forma={effetto.formaDopo}
            formaDa={cambioStato || menoMovimento ? undefined : effetto.formaPrima}
            prossimaSoglia={effetto.prossimaSoglia}
            nota={effetto.prossimaSoglia === null ? undefined : mancanoTesto(effetto.mancano)}
            evidenzia={cambioStato ? livello : undefined}
          />
        )}
      </section>

      <div className={`dopo__album ${finito ? 'anim-comparsa' : 'nascosto'}`}>
        <span className="etichetta">Album</span>
        <span className={`numero${sblocco && finito ? ' anim-scatto' : ''}`} style={{ display: 'inline-block' }}>
          {Math.round(album)} / 20
        </span>
      </div>

      <div className="dopo__piede">
        <button className="pulsante-principale" type="button" onClick={onTorna}>
          Torna al coniglio
        </button>
      </div>
    </main>
  );
}
