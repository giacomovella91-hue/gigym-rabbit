import { useEffect, useState } from 'react';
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
import { Tattile, tocco } from './ui/tattile';
import { formaIntera } from './util/testi';

type Schermata =
  | { nome: 'home' }
  | { nome: 'impostazioni' }
  | { nome: 'registra' }
  | { nome: 'dopo'; esito: EsitoRegistrazione }
  | { nome: 'statistiche'; esito: string | null }
  | { nome: 'modifica'; sessione: Sessione }
  | { nome: 'album' };

// In Safari l'app non si usa: i dati finirebbero in uno spazio separato da quello
// dell'app installata. In sviluppo sul computer la schermata di installazione si salta.
const installata = inModalitaApp();
const consentita = installata || import.meta.env.DEV;

function cambioForma(prima: number, dopo: number): string {
  const a = formaIntera(prima);
  const b = formaIntera(dopo);
  return a === b ? `La forma di oggi resta ${a}.` : `Forma di oggi: ${a} → ${b}.`;
}

export function App() {
  const [prontaOffline, setProntaOffline] = useState(false);
  const [aggiornamento, setAggiornamento] = useState(false);
  const [schermata, setSchermata] = useState<Schermata>({ nome: 'home' });
  // Giorno dell'ultima sessione salvata: la sua casella nella settimana fa uno scatto.
  const [ultimaSalvata, setUltimaSalvata] = useState<string | null>(null);
  const { stato, sostituisci } = useDati(consentita);

  const vai = (s: Schermata) => {
    if (s.nome !== 'home') setUltimaSalvata(null);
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
    if (aggiornamento && schermata.nome === 'home') window.location.reload();
  }, [aggiornamento, schermata.nome]);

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
    setSchermata({ nome: 'dopo', esito });
  }

  async function salvaModifica(sessione: Sessione) {
    tocco();
    const esito = modificaSessione(dati, sessione, oggi);
    await sostituisci(esito.dati);
    statistiche(`Allenamento modificato. ${cambioForma(esito.formaPrima, esito.formaDopo)}`);
  }

  async function elimina(sessione: Sessione) {
    tocco();
    const esito = eliminaSessione(dati, sessione.id, oggi);
    await sostituisci(esito.dati);
    statistiche(
      `Allenamento eliminato. ${cambioForma(esito.formaPrima, esito.formaDopo)} Gli stati già scoperti restano nell'album.`,
    );
  }

  let schermo;
  if (!salvati && schermata.nome !== 'impostazioni') {
    schermo = (
      <PrimoAvvio
        onInizia={(obiettivo) => sostituisci(datiIniziali(oggi, obiettivo))}
        onImporta={() => vai({ nome: 'impostazioni' })}
      />
    );
  } else {
    switch (schermata.nome) {
      case 'impostazioni':
        schermo = (
          <Impostazioni
            dati={dati}
            oggi={oggi}
            installata={installata}
            prontaOffline={prontaOffline}
            onIndietro={home}
            onImporta={sostituisci}
            onSalva={sostituisci}
          />
        );
        break;
      case 'registra':
        schermo = <Registra dati={dati} oggi={oggi} onAnnulla={home} onSalva={salvaSessione} />;
        break;
      case 'modifica':
        schermo = (
          <Registra
            key={schermata.sessione.id}
            dati={dati}
            oggi={oggi}
            modifica={schermata.sessione}
            onAnnulla={() => statistiche()}
            onSalva={salvaModifica}
            onElimina={elimina}
          />
        );
        break;
      case 'dopo':
        schermo = <Dopo esito={schermata.esito} oggi={oggi} onTorna={home} />;
        break;
      case 'statistiche':
        schermo = (
          <Statistiche
            dati={dati}
            oggi={oggi}
            forma={forma}
            esito={schermata.esito}
            onIndietro={home}
            onModifica={(s) => vai({ nome: 'modifica', sessione: s })}
            onAlbum={() => vai({ nome: 'album' })}
          />
        );
        break;
      case 'album':
        schermo = <Album scoperte={dati.scoperte} livelloAttuale={forma.livello} onIndietro={() => statistiche()} />;
        break;
      default:
        schermo = (
          <Home
            dati={dati}
            oggi={oggi}
            forma={forma}
            appenaSalvata={ultimaSalvata}
            onImpostazioni={() => vai({ nome: 'impostazioni' })}
            onRegistra={() => vai({ nome: 'registra' })}
            onStatistiche={() => statistiche()}
          />
        );
    }
  }

  return (
    <>
      <Tattile />
      {schermo}
    </>
  );
}
