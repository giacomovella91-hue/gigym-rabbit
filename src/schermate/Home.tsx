import { useEffect, useState } from 'react';
import { Coniglio, PannelloConiglio } from '../coniglio/Coniglio';
import { stato as statoConiglio } from '../coniglio/stati';
import { nuoviRecord, type NuovoRecord } from '../dati/progressi';
import type { EsitoRegistrazione } from '../dati/registra';
import { passoTesto } from '../dati/statistiche';
import { settimanaCorrente } from '../dati/sessioni';
import { NOMI_TIPO, type Dati, type Sessione } from '../dati/tipi';
import { confronta, leggiVista, salvaVista } from '../dati/vista';
import type { RisultatoForma } from '../modello/forma';
import { BarraStati } from '../ui/BarraStati';
import { useConteggio, useMenoMovimento } from '../ui/movimento';
import { Pioggia } from '../ui/Pioggia';
import { Settimana } from '../ui/Settimana';
import { tocco } from '../ui/tattile';
import { dataBreve, dataLunga, daGiornoLocale } from '../util/data';
import { aggiungiGiorni } from '../util/giorni';
import { numeroTesto, puntiTesto } from '../util/testi';
import './home.css';

interface Props {
  dati: Dati;
  oggi: string;
  forma: RisultatoForma;
  /** Allenamento appena salvato: il coniglio festeggia qui, nella Home. */
  festa: EsitoRegistrazione | null;
  /** Una riga dopo una modifica o un annullamento. */
  avviso: string | null;
  onRegistra: () => void;
  onStatistiche: () => void;
  onModifica: (s: Sessione) => void;
  onAnnulla: (s: Sessione) => void;
}

const recordTesto = (r: NuovoRecord) =>
  r.tipo === 'passo'
    ? `Record di passo · ${passoTesto(r.valore)}`
    : r.tipo === 'distanza'
      ? `Corsa più lunga · ${numeroTesto(r.valore)}\u00a0km`
      : `Record ${r.nome} · ${numeroTesto(r.valore)}\u00a0kg`;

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

export function Home({ dati, oggi, forma, festa, avviso, onRegistra, onStatistiche, onModifica, onAnnulla }: Props) {
  const settimana = settimanaCorrente(dati, oggi);
  const menoMovimento = useMenoMovimento();

  // Festa dopo un salvataggio
  const effetto = festa?.effetto ?? null;
  const sblocco = (festa?.statiSbloccati.length ?? 0) > 0;
  const cambioStato = !!effetto && effetto.livelloDopo !== effetto.livelloPrima;
  const [fase, setFase] = useState<Fase>(festa && !menoMovimento ? 'salto' : 'fine');
  useEffect(() => {
    if (!festa || menoMovimento) return;
    const timer = sequenza(sblocco, cambioStato).map(([f, ms]) => setTimeout(() => setFase((x) => (dopoDi(x, f) ? x : f)), ms));
    return () => timer.forEach(clearTimeout);
  }, [festa, sblocco, cambioStato, menoMovimento]);
  useEffect(() => {
    // il tocco tattile allo sblocco: funziona solo se il sistema lo consente fuori da un gesto
    if (fase === 'rivela' && sblocco) tocco();
  }, [fase, sblocco]);
  const finito = fase === 'fine';
  const rivelato = dopoDi(fase, 'rivela');

  // Cosa è cambiato dall'ultima volta che ha visto la Home (solo se la forma è scesa).
  const [confronto, setConfronto] = useState(() => (festa ? null : confronta(leggiVista(), forma, oggi)));
  useEffect(() => {
    // anche a app aperta, se cambia il giorno
    if (!festa) setConfronto((c) => confronta(leggiVista(), forma, oggi) ?? c);
    salvaVista({ data: oggi, forma: forma.forma, livello: forma.livello });
  }, [forma, oggi, festa]);

  const formaCalo = useConteggio(confronto?.formaPrima ?? forma.forma, forma.forma, true, 1200, menoMovimento);
  const formaFesta = useConteggio(
    effetto?.formaPrima ?? forma.forma,
    effetto?.formaDopo ?? forma.forma,
    dopoDi(fase, 'conta'),
    900,
    finito,
  );
  const formaMostrata = effetto ? formaFesta : formaCalo;
  const livelloMostrato = effetto && !rivelato ? effetto.livelloPrima : forma.livello;
  const s = statoConiglio(livelloMostrato);

  let coniglio;
  if (effetto && !finito) {
    if (fase === 'sagoma' || fase === 'flash')
      coniglio = <Coniglio livello={effetto.livelloDopo} sagoma animazione="nessuna" className="anim-lampeggio" />;
    else if (fase === 'salto') coniglio = <Coniglio livello={effetto.livelloPrima} className="anim-salto" />;
    else if (fase === 'rivela') coniglio = <Coniglio livello={effetto.livelloDopo} className="anim-comparsa" />;
  }

  const record = festa ? nuoviRecord(festa.dati.sessioni.filter((x) => x.id !== festa.sessione.id), festa.sessione) : [];

  const giorno = festa
    ? festa.sessione.data === oggi
      ? 'oggi'
      : festa.sessione.data === aggiungiGiorni(oggi, -1)
        ? 'ieri'
        : dataBreve(festa.sessione.data)
    : '';

  return (
    <main className="schermata">
      <header className="home__testata">
        <div className="home__titolo">
          <span className="marchio">
            GIGYM <span className="marchio__accento">RABBIT</span>
          </span>
          <span className="etichetta">{dataLunga(daGiornoLocale(oggi))}</span>
        </div>
      </header>

      <PannelloConiglio
        livello={livelloMostrato}
        forma={formaMostrata}
        coniglio={coniglio}
        classeForma={effetto && finito && !menoMovimento ? 'anim-scatto' : undefined}
        onPancia={finito ? onStatistiche : () => setFase('fine')}
      >
        {effetto && (fase === 'salto' || fase === 'conta') ? <Pioggia /> : null}
        {fase === 'flash' && <div className="flash" />}
      </PannelloConiglio>

      <div className="home__stato">
        <h1 className="home__nome">{s.nome}</h1>
        {sblocco && rivelato && <span className="etichetta home__nuovo anim-comparsa">Nuovo stato · {livelloMostrato}/20</span>}
      </div>

      <BarraStati
        livello={livelloMostrato}
        forma={effetto && finito ? effetto.formaDopo : forma.forma}
        formaDa={
          menoMovimento ? undefined : effetto ? (finito && !cambioStato ? effetto.formaPrima : undefined) : confronto?.formaPrima
        }
        prossimaSoglia={forma.prossimaSoglia}
        nota={effetto ? undefined : confronto?.testo}
        evidenzia={effetto && finito && cambioStato ? forma.livello : undefined}
      />

      <Settimana
        giorni={settimana.giorni}
        oggi={oggi}
        fatte={settimana.fatte}
        obiettivo={settimana.obiettivo}
        appena={festa && finito ? festa.sessione.data : null}
      />

      <div className="home__piede">
        {festa && (
          <section
            className={`card home__salvato ${finito ? 'anim-comparsa' : 'nascosto'}`}
            role="status"
            aria-label="Allenamento salvato"
          >
            <span className="home__salvato-testo">
              <span className="home__punti">{effetto!.delta === 0 ? 'Già contato' : puntiTesto(effetto!.delta)}</span>
              <span>
                {NOMI_TIPO[festa.sessione.tipo]} · {giorno}
              </span>
            </span>
            <button type="button" className="pulsante-secondario home__azione" onClick={() => onModifica(festa.sessione)}>
              Modifica
            </button>
            <button type="button" className="pulsante-secondario home__azione" onClick={() => onAnnulla(festa.sessione)}>
              Annulla
            </button>
            {record.map((r) => (
              <span key={recordTesto(r)} className="home__record">
                {recordTesto(r)}
              </span>
            ))}
          </section>
        )}
        {!festa && avviso && (
          <p className="card home__avviso anim-comparsa" role="status">
            {avviso}
          </p>
        )}
        <button className="pulsante-principale" type="button" onClick={onRegistra}>
          Registra allenamento
        </button>
      </div>
    </main>
  );
}
