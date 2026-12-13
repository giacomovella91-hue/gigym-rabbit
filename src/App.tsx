import { useCallback, useEffect, useState } from 'react';
import { eliminaSessione, modificaSessione } from './dati/modifica';
import { registraSessione, type EsitoRegistrazione } from './dati/registra';
import { datiIniziali, type Sessione } from './dati/tipi';
import { useDati } from './dati/useDati';
import { salvaVista } from './dati/vista';
import { avviaPwa, inModalitaApp } from './pwa';
import { Album } from './schermate/Album';
import { Home } from './schermate/Home';
import { Impostazioni } from './schermate/Impostazioni';
import { Installa } from './schermate/Installa';
import { PrimoAvvio } from './schermate/PrimoAvvio';
import { Registra } from './schermate/Registra';
import { Statistiche } from './schermate/Statistiche';
import { Storico } from './schermate/Storico';
import { Navigazione, type Scheda } from './ui/Navigazione';
import { Tattile, tocco } from './ui/tattile';
import { formaIntera } from './util/testi';

type Schermata = Scheda;

/** Il pannello di registrazione, sopra la schermata. */
type Foglio = null | { modo: 'nuovo' } | { modo: 'modifica'; sessione: Sessione };

// In Safari l'app non si usa: i dati finirebbero in uno spazio separato da quello
// dell'app installata. In sviluppo sul computer la schermata di installazione si salta.
const installata = inModalitaApp();
const consentita = installata || import.meta.env.DEV;

const cambioForma = (prima: number, dopo: number) => `forma ${formaIntera(prima)} → ${formaIntera(dopo)}`;

export function App() {
  const [prontaOffline, setProntaOffline] = useState(false);
  const [aggiornamento, setAggiornamento] = useState(false);
  const [schermata, setSchermata] = useState<Schermata>('home');
  const [foglio, setFoglio] = useState<Foglio>(null);
  const chiudiFoglio = useCallback(() => setFoglio(null), []);
  // Allenamento appena salvato: il coniglio festeggia nella Home.
  const [festa, setFesta] = useState<EsitoRegistrazione | null>(null);
  // Una riga dopo una modifica, un'eliminazione o un annullamento.
  const [avviso, setAvviso] = useState<string | null>(null);
  const { stato, sostituisci } = useDati(consentita);

  const vai = (s: Schermata) => {
    setFesta(null);
    setAvviso(null);
    setFoglio(null);
    setSchermata(s);
  };

  useEffect(() => {
    avviaPwa({ onProntaOffline: () => setProntaOffline(true), onAggiornamento: () => setAggiornamento(true) });
  }, []);

  useEffect(() => {
    // scrollTo può restituire una Promise nei browser recenti: non va restituita all'effetto
    window.scrollTo(0, 0);
  }, [schermata]);

  // Una versione nuova ricarica la pagina solo sulla Home: mai mentre si compila
  // un allenamento, si guarda il risultato o si conferma un import.
  useEffect(() => {
    if (aggiornamento && schermata === 'home' && !foglio && !festa) window.location.reload();
  }, [aggiornamento, schermata, foglio, festa]);

  if (!consentita) return <Installa />;
  if (stato.fase === 'caricamento') return null;
  if (stato.fase === 'errore') {
    return (
      <main className="schermata" style={{ justifyContent: 'center' }}>
        <h1>Dati non leggibili</h1>
        <p className="testo-2">I dati salvati non superano il controllo ({stato.messaggio}). Non li ho modificati.</p>
      </main>
    );
  }
  const { dati, oggi, forma, salvati } = stato;

  async function salvaSessione(sessione: Sessione) {
    tocco(); // dentro il gesto del tocco su Salva, prima di qualsiasi attesa
    const esito = registraSessione(dati, sessione, oggi);
    await sostituisci(esito.dati);
    // la festa avviene nella Home: niente schermata da cui tornare
    setFoglio(null);
    setAvviso(null);
    setSchermata('home');
    setFesta(esito);
    window.scrollTo(0, 0);
  }

  // Modifiche ed eliminazioni restano sulla schermata da cui partono, con una riga di esito.
  async function salvaModifica(sessione: Sessione) {
    tocco();
    const esito = modificaSessione(dati, sessione, oggi);
    await sostituisci(esito.dati);
    // il calo mostrato nella Home riguarda solo i giorni passati, non le modifiche
    salvaVista({ data: oggi, forma: esito.formaDopo, livello: esito.livelloDopo });
    setFoglio(null);
    setFesta(null);
    setAvviso(`Modificato · ${cambioForma(esito.formaPrima, esito.formaDopo)}`);
  }

  async function elimina(sessione: Sessione, parola = 'Eliminato') {
    tocco();
    const esito = eliminaSessione(dati, sessione.id, oggi);
    await sostituisci(esito.dati);
    salvaVista({ data: oggi, forma: esito.formaDopo, livello: esito.livelloDopo });
    setFoglio(null);
    setFesta(null);
    setAvviso(`${parola} · ${cambioForma(esito.formaPrima, esito.formaDopo)}`);
  }

  if (!salvati && schermata !== 'impostazioni') {
    return (
      <>
        <Tattile />
        <PrimoAvvio
          onInizia={(obiettivo) => sostituisci(datiIniziali(oggi, obiettivo))}
          onImporta={() => vai('impostazioni')}
        />
      </>
    );
  }

  const modifica = (s: Sessione) => setFoglio({ modo: 'modifica', sessione: s });

  let schermo;
  switch (schermata) {
    case 'impostazioni':
      schermo = (
        <Impostazioni
          dati={dati}
          oggi={oggi}
          installata={installata}
          prontaOffline={prontaOffline}
          onImporta={sostituisci}
          onSalva={sostituisci}
        />
      );
      break;
    case 'storico':
      schermo = <Storico dati={dati} oggi={oggi} avviso={avviso} onModifica={modifica} />;
      break;
    case 'statistiche':
      schermo = <Statistiche dati={dati} oggi={oggi} forma={forma} />;
      break;
    case 'album':
      schermo = <Album scoperte={dati.scoperte} livelloAttuale={forma.livello} />;
      break;
    default:
      schermo = (
        <Home
          key={festa ? festa.sessione.id : 'home'}
          dati={dati}
          oggi={oggi}
          forma={forma}
          festa={festa}
          avviso={avviso}
          onRegistra={() => setFoglio({ modo: 'nuovo' })}
          onStatistiche={() => vai('statistiche')}
          onModifica={modifica}
          onAnnulla={(s) => elimina(s, 'Annullato')}
        />
      );
  }

  return (
    <div className="con-navigazione">
      <Tattile />
      {/* con il pannello aperto, il resto non si raggiunge né si legge */}
      <div inert={!!foglio}>
        {schermo}
        <Navigazione attiva={schermata} onVai={vai} />
      </div>
      {foglio && (
        <Registra
          key={foglio.modo === 'modifica' ? foglio.sessione.id : 'nuovo'}
          dati={dati}
          oggi={oggi}
          modifica={foglio.modo === 'modifica' ? foglio.sessione : undefined}
          onChiudi={chiudiFoglio}
          onSalva={foglio.modo === 'modifica' ? salvaModifica : salvaSessione}
          onElimina={foglio.modo === 'modifica' ? (s) => elimina(s) : undefined}
        />
      )}
    </div>
  );
}
