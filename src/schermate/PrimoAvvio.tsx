import { useState } from 'react';
import { Coniglio } from '../coniglio/Coniglio';
import { OBIETTIVO_PREDEFINITO } from '../dati/tipi';
import '../ui/componenti.css';
import { SceltaObiettivo, type Valori } from '../ui/SceltaObiettivo';
import './installa.css';

interface Props {
  onInizia: (obiettivo: Valori) => Promise<void>;
  onImporta: () => void;
}

/** Solo nell'app installata, quando non c'è ancora niente di salvato. */
export function PrimoAvvio({ onInizia, onImporta }: Props) {
  const [obiettivo, setObiettivo] = useState<Valori>({ ...OBIETTIVO_PREDEFINITO });
  const [avvio, setAvvio] = useState(false);
  return (
    <main className="schermata installa">
      <div className="installa__coniglio anim-comparsa">
        <Coniglio livello={7} lato={192} />
      </div>
      <div className="anim-comparsa" style={{ animationDelay: '150ms' }}>
        <h1>Allenati e il coniglio cresce.</h1>
        <p className="testo-2" style={{ marginTop: 6 }}>
          Se ti fermi, cala piano.
        </p>
      </div>
      <section className="card anim-comparsa" style={{ animationDelay: '300ms' }} aria-labelledby="t-obiettivo">
        <h2 id="t-obiettivo" className="etichetta">Quante volte a settimana?</h2>
        <SceltaObiettivo valori={obiettivo} onCambia={setObiettivo} />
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
        Importa un export
      </button>
    </main>
  );
}
