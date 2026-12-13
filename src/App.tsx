import { useCallback, useEffect, useState } from 'react';
import { eliminaSessione, modificaSessione } from './dati/modifica';
import { registraSessione, type EsitoRegistrazione } from './dati/registra';
import { datiIniziali, type Sessione } from './dati/tipi';
import { useDati } from './dati/useDati';
import { avviaPwa, inModalitaApp } from './pwa';
import { Album } from './schermate/Album';
import { Dopo } from './schermate/Dopo';
import { Home } from './schermate/Home';
import { Impostazioni } from './schermate/Impostazioni';
import { Installa } from './schermate/Installa';
import { PrimoAvvio } from './schermate/PrimoAvvio';
import { Registra } from './schermate/Registra';
import { Statistiche } from './schermate/Statistiche';
import { Navigazione, type Scheda } from './ui/Navigazione';
import { Tattile, tocco } from './ui/tattile';
import { formaIntera } from './util/testi';

type Schermata =
  | { nome: 'home' }
  | { nome: 'impostazioni' }
  | { nome: 'dopo'; esito: EsitoRegistrazione }
  | { nome: 'statistiche'; esito: string | null }
  | { nome: 'album' };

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
  const [schermata, setSchermata] = useState<Schermata>({ nome: 'home' });
  const [foglio, setFoglio] = useState<Foglio>(null);
  const chiudiFoglio = useCallback(() => setFoglio(null), []);
  // Giorno dell'ultima sessione salvata: la sua casella nella settimana fa uno scatto.
  const [ultimaSalvata, setUltimaSalvata] = useState<string | null>(null);
  const { stato, sostituisci } = useDati(consentita);

  const vai = (s: Schermata) => {
    if (s.nome !== 'home') setUltimaSalvata(null);
    setFoglio(null);
    setSchermata(s);
  };
  const home = () => vai({ nome: 'home' });
  const statistiche = (esito: string | null = null) => vai({ nome: 'statistiche', esito });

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
    if (aggiornamento && schermata.nome === 'home' && !foglio) window.location.reload();
  }, [aggiornamento, schermata.nome, foglio]);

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
    setUltimaSalvata(sessione.data);
    setFoglio(null);
    setSchermata({ nome: 'dopo', esito });
  }

  async function salvaModifica(sessione: Sessione) {
    tocco();
    const esito = modificaSessione(dati, sessione, oggi);
    await sostituisci(esito.dati);
    statistiche(`Modificato · ${cambioForma(esito.formaPrima, esito.formaDopo)}`);
  }

  async function elimina(sessione: Sessione) {
    tocco();
    const esito = eliminaSessione(dati, sessione.id, oggi);
    await sostituisci(esito.dati);
    statistiche(`Eliminato · ${cambioForma(esito.formaPrima, esito.formaDopo)}`);
  }

  if (!salvati && schermata.nome !== 'impostazioni') {
    return (
      <>
        <Tattile />
        <PrimoAvvio
          onInizia={(obiettivo) => sostituisci(datiIniziali(oggi, obiettivo))}
          onImporta={() => vai({ nome: 'impostazioni' })}
        />
      </>
    );
  }

  let schermo;
  switch (schermata.nome) {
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
    case 'dopo':
      schermo = <Dopo esito={schermata.esito} onTorna={home} />;
      break;
    case 'statistiche':
      schermo = (
        <Statistiche
          dati={dati}
          oggi={oggi}
          forma={forma}
          esito={schermata.esito}
          onModifica={(s) => setFoglio({ modo: 'modifica', sessione: s })}
        />
      );
      break;
    case 'album':
      schermo = <Album scoperte={dati.scoperte} livelloAttuale={forma.livello} />;
      break;
    default:
      schermo = (
        <Home
          dati={dati}
          oggi={oggi}
          forma={forma}
          appenaSalvata={ultimaSalvata}
          onRegistra={() => setFoglio({ modo: 'nuovo' })}
          onStatistiche={() => statistiche()}
        />
      );
  }

  const scheda: Scheda = schermata.nome === 'dopo' ? 'home' : schermata.nome;

  return (
    <div className="con-navigazione">
      <Tattile />
      {schermo}
      <Navigazione attiva={scheda} onVai={(s) => (s === 'statistiche' ? statistiche() : vai({ nome: s }))} />
      {foglio && (
        <Registra
          key={foglio.modo === 'modifica' ? foglio.sessione.id : 'nuovo'}
          dati={dati}
          oggi={oggi}
          modifica={foglio.modo === 'modifica' ? foglio.sessione : undefined}
          onChiudi={chiudiFoglio}
          onSalva={foglio.modo === 'modifica' ? salvaModifica : salvaSessione}
          onElimina={foglio.modo === 'modifica' ? elimina : undefined}
        />
      )}
    </div>
  );
}
