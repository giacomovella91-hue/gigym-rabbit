import { Coniglio } from '../coniglio/Coniglio';
import { AggiungiHome, Condividi } from '../ui/icone';
import './installa.css';

/** Mostrata quando la pagina è aperta in Safari e non come app installata. */
export function Installa() {
  return (
    <main className="schermata installa">
      <div className="installa__coniglio">
        <Coniglio livello={7} lato={128} />
      </div>
      <div>
        <h1>Installa GIGYM RABBIT</h1>
        <p className="testo-2" style={{ marginTop: 8 }}>
          L'app funziona solo dalla schermata Home. In Safari i dati resterebbero separati e non li ritroveresti
          nell'app.
        </p>
      </div>
      <ol className="installa__passi card">
        <li>
          <span className="installa__numero">01</span>
          <span>
            Tocca Condividi{' '}
            <span className="installa__icona">
              <Condividi />
            </span>{' '}
            in Safari. Se non lo vedi, è nel menu con i tre puntini.
          </span>
        </li>
        <li>
          <span className="installa__numero">02</span>
          <span>
            Scegli «Aggiungi alla schermata Home»{' '}
            <span className="installa__icona">
              <AggiungiHome />
            </span>
          </span>
        </li>
        <li>
          <span className="installa__numero">03</span>
          <span>Lascia attivo «Apri come app web» e tocca Aggiungi.</span>
        </li>
        <li>
          <span className="installa__numero">04</span>
          <span>Apri GIGYM RABBIT dall'icona sulla schermata Home.</span>
        </li>
      </ol>
      <p className="testo-3">Se l'hai già installata, aprila dall'icona: i tuoi dati sono lì.</p>
    </main>
  );
}
