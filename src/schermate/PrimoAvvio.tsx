import { useState } from 'react';
import { Coniglio } from '../coniglio/Coniglio';
import { puntiPerSessione } from '../modello/forma';
import '../ui/componenti.css';
import { puntiTesto } from '../util/testi';
import './installa.css';

interface Props {
  onInizia: (obiettivo: number) => Promise<void>;
  onImporta: () => void;
}

/** Solo nell'app installata, quando non c'è ancora niente di salvato. */
export function PrimoAvvio({ onInizia, onImporta }: Props) {
  const [obiettivo, setObiettivo] = useState(3);
  const [avvio, setAvvio] = useState(false);
  return (
    <main className="schermata installa">
      <div className="installa__coniglio anim-comparsa">
        <Coniglio livello={7} lato={192} />
      </div>
      <div className="anim-comparsa" style={{ animationDelay: '150ms' }}>
        <h1>Ciao. Lui è il tuo coniglio.</h1>
        <p className="testo-2" style={{ marginTop: 8 }}>
          Ogni allenamento che registri lo fa crescere. Nei giorni senza, la sua forma cala piano. Ha 20 stati da
          scoprire: quanto sale dipende da quanto ti alleni rispetto al tuo obiettivo.
        </p>
      </div>
      <section className="card anim-comparsa" style={{ animationDelay: '300ms' }} aria-labelledby="t-obiettivo">
        <h2 id="t-obiettivo" className="etichetta">Quante volte a settimana vuoi allenarti?</h2>
        <div className="passi">
          <button type="button" className="scelta passi__segno" aria-label="Uno in meno" disabled={obiettivo <= 1}
            onClick={() => setObiettivo((o) => Math.max(1, o - 1))}>
            −
          </button>
          <output className="passi__valore" aria-live="polite">
            {obiettivo}
            <small>a settimana</small>
          </output>
          <button type="button" className="scelta passi__segno" aria-label="Uno in più" disabled={obiettivo >= 7}
            onClick={() => setObiettivo((o) => Math.min(7, o + 1))}>
            +
          </button>
        </div>
        <p className="testo-2" style={{ fontSize: 14 }}>
          Ogni allenamento varrà {puntiTesto(puntiPerSessione(obiettivo)).slice(1)} punti. Potrai cambiarlo nelle
          Impostazioni.
        </p>
      </section>
      <button
        className="pulsante-principale"
        type="button"
        disabled={avvio}
        onClick={async () => {
          setAvvio(true);
          try {
            await onInizia(obiettivo);
          } catch {
            setAvvio(false);
          }
        }}
      >
        Inizia
      </button>
      <button className="pulsante-secondario" type="button" onClick={onImporta}>
        Ho un export: importa i dati
      </button>
    </main>
  );
}
