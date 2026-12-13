import { useEffect, useState } from 'react';
import { registraSessione, type EsitoRegistrazione } from './dati/registra';
import type { Sessione } from './dati/tipi';
import { useDati } from './dati/useDati';
import { avviaPwa, inModalitaApp } from './pwa';
import { Dopo } from './schermate/Dopo';
import { Home } from './schermate/Home';
import { Impostazioni } from './schermate/Impostazioni';
import { Installa } from './schermate/Installa';
import { Registra } from './schermate/Registra';

type Schermata =
  | { nome: 'home' }
  | { nome: 'impostazioni' }
  | { nome: 'registra' }
  | { nome: 'dopo'; esito: EsitoRegistrazione };

// In Safari l'app non si usa: i dati finirebbero in uno spazio separato da quello
// dell'app installata. In sviluppo sul computer la schermata di installazione si salta.
const installata = inModalitaApp();
const consentita = installata || import.meta.env.DEV;

export function App() {
  const [prontaOffline, setProntaOffline] = useState(false);
  const [aggiornamento, setAggiornamento] = useState(false);
  const [schermata, setSchermata] = useState<Schermata>({ nome: 'home' });
  const { stato, sostituisci } = useDati(consentita);
  const home = () => setSchermata({ nome: 'home' });

  useEffect(() => {
    avviaPwa({ onProntaOffline: () => setProntaOffline(true), onAggiornamento: () => setAggiornamento(true) });
  }, []);

  useEffect(() => {
    // scrollTo può restituire una Promise nei browser recenti: non va restituita all'effetto
    window.scrollTo(0, 0);
  }, [schermata.nome]);

  // Una versione nuova ricarica la pagina solo sulla Home: mai mentre si compila
  // un allenamento, si guarda il risultato o si conferma un import.
  useEffect(() => {
    if (aggiornamento && schermata.nome === 'home') window.location.reload();
  }, [aggiornamento, schermata.nome]);

  if (!consentita) return <Installa />;
  if (stato.fase === 'caricamento') return null;
  if (stato.fase === 'errore') {
    return (
      <main className="schermata" style={{ justifyContent: 'center' }}>
        <h1>Dati non leggibili</h1>
        <p className="testo-2">
          I dati salvati non superano il controllo ({stato.messaggio}). Non li ho modificati.
        </p>
      </main>
    );
  }

  async function salvaSessione(sessione: Sessione) {
    if (stato.fase !== 'pronto') return;
    const esito = registraSessione(stato.dati, sessione, stato.oggi);
    await sostituisci(esito.dati);
    setSchermata({ nome: 'dopo', esito });
  }

  switch (schermata.nome) {
    case 'impostazioni':
      return (
        <Impostazioni
          dati={stato.dati}
          oggi={stato.oggi}
          installata={installata}
          prontaOffline={prontaOffline}
          onIndietro={home}
          onImporta={sostituisci}
        />
      );
    case 'registra':
      return <Registra dati={stato.dati} oggi={stato.oggi} onAnnulla={home} onSalva={salvaSessione} />;
    case 'dopo':
      return <Dopo esito={schermata.esito} onTorna={home} />;
    default:
      return (
        <Home
          dati={stato.dati}
          oggi={stato.oggi}
          forma={stato.forma}
          onImpostazioni={() => setSchermata({ nome: 'impostazioni' })}
          onRegistra={() => setSchermata({ nome: 'registra' })}
        />
      );
  }
}
