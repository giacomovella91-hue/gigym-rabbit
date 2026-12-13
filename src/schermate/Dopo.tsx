import { Coniglio, PannelloConiglio } from '../coniglio/Coniglio';
import { stato as statoConiglio } from '../coniglio/stati';
import type { EsitoRegistrazione } from '../dati/registra';
import { NOMI_TIPO } from '../dati/tipi';
import { BarraStati } from '../ui/BarraStati';
import { dataBreve } from '../util/data';
import { formaIntera, mancanoTesto, puntiTesto } from '../util/testi';
import './dopo.css';

interface Props {
  esito: EsitoRegistrazione;
  onTorna: () => void;
}

export function Dopo({ esito, onTorna }: Props) {
  const { effetto, statiSbloccati, sessione, dati } = esito;
  const livello = effetto.livelloDopo;
  const prossimo = livello < 20 ? livello + 1 : null;
  const prossimoScoperto = prossimo !== null && dati.scoperte.some((s) => s.livello === prossimo);
  const sbloccato = statiSbloccati.length > 0 ? statoConiglio(statiSbloccati[statiSbloccati.length - 1]) : null;
  const altriSbloccati = statiSbloccati.slice(0, -1).map((l) => statoConiglio(l).nome);

  return (
    <main className="schermata">
      <header className="dopo__testa">
        <span className="etichetta">Sessione salvata</span>
        <span className="etichetta">
          {NOMI_TIPO[sessione.tipo]} · {dataBreve(sessione.data)}
        </span>
      </header>

      <PannelloConiglio livello={livello} forma={effetto.formaDopo} />

      <section className="card" aria-label="Punti guadagnati">
        <div className="dopo__punti">
          <span className="dopo__delta">{puntiTesto(effetto.delta)}</span>
          <span className="dopo__forma">
            FORMA {formaIntera(effetto.formaPrima)} → <strong>{formaIntera(effetto.formaDopo)}</strong>
          </span>
        </div>
        {effetto.delta === 0 && (
          <p className="testo-2">Questa sessione è salvata ma non aggiunge punti: ne contano al massimo 2 al giorno.</p>
        )}
      </section>

      {sbloccato && (
        <section className="card dopo__sblocco" role="status">
          <span className="etichetta">Nuovo stato sbloccato</span>
          <p>
            {sbloccato.nome} · {sbloccato.livello} / 20
          </p>
          {altriSbloccati.length > 0 && <p className="testo-2" style={{ fontSize: 15, fontWeight: 400 }}>Anche: {altriSbloccati.join(', ')}.</p>}
        </section>
      )}

      <section className="card" aria-label="Prossimo stato">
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
        <BarraStati
          livello={livello}
          prossimaSoglia={effetto.prossimaSoglia}
          nota={effetto.prossimaSoglia === null ? undefined : mancanoTesto(effetto.mancano)}
        />
      </section>

      <div className="dopo__album">
        <span className="etichetta">Album</span>
        <span className="numero">{dati.scoperte.length} / 20</span>
      </div>

      <div className="dopo__piede">
        <button className="pulsante-principale" type="button" onClick={onTorna}>
          Torna al coniglio
        </button>
      </div>
    </main>
  );
}
