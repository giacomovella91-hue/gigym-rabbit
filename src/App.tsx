import { useEffect, useState } from 'react';
import { useDati } from './dati/useDati';
import { avviaPwa, inModalitaApp } from './pwa';
import { Home } from './schermate/Home';
import { Impostazioni } from './schermate/Impostazioni';
import { Installa } from './schermate/Installa';

type Schermata = 'home' | 'impostazioni';

// In Safari l'app non si usa: i dati finirebbero in uno spazio separato da quello
// dell'app installata. In sviluppo sul computer la schermata di installazione si salta.
const installata = inModalitaApp();
const consentita = installata || import.meta.env.DEV;

export function App() {
  const [prontaOffline, setProntaOffline] = useState(false);
  const [schermata, setSchermata] = useState<Schermata>('home');
  const { stato, sostituisci } = useDati(consentita);

  useEffect(() => {
    avviaPwa(() => setProntaOffline(true));
  }, []);
  useEffect(() => {
    // scrollTo può restituire una Promise nei browser recenti: non va restituita all'effetto
    window.scrollTo(0, 0);
  }, [schermata]);

  if (!consentita) return <Installa />;
  if (stato.fase === 'caricamento') return null;
  if (stato.fase === 'errore') {
    return (
      <main className="schermata" style={{ justifyContent: 'center' }}>
        <h1>Dati non leggibili</h1>
        <p className="testo-2">
          I dati salvati non superano il controllo ({stato.messaggio}). Non li ho modificati. Se hai un export
          recente potrai reimportarlo.
        </p>
      </main>
    );
  }

  if (schermata === 'impostazioni') {
    return (
      <Impostazioni
        dati={stato.dati}
        oggi={stato.oggi}
        installata={installata}
        prontaOffline={prontaOffline}
        onIndietro={() => setSchermata('home')}
        onImporta={sostituisci}
      />
    );
  }
  return <Home forma={stato.forma} onImpostazioni={() => setSchermata('impostazioni')} />;
}
