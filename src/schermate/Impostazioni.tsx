import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { esporta, leggiFile } from '../dati/file';
import { cambiaObiettivo } from '../dati/modifica';
import { obiettivoAl } from '../dati/sessioni';
import { puntiPerSessione } from '../modello/forma';
import { puntiTesto } from '../util/testi';
import { riepilogo } from '../dati/scambio';
import type { Dati } from '../dati/tipi';
import { Indietro } from '../ui/icone';
import { dataBreve } from '../util/data';
import '../ui/componenti.css';
import './impostazioni.css';

interface Props {
  dati: Dati;
  oggi: string;
  installata: boolean;
  prontaOffline: boolean;
  onIndietro: () => void;
  onImporta: (dati: Dati) => Promise<void>;
  onSalva: (dati: Dati) => Promise<void>;
}

type Messaggio = { tipo: 'info' | 'errore'; testo: string } | null;

const sessioniTesto = (n: number) => (n === 1 ? '1 sessione' : `${n} sessioni`);

const punti = (o: number) => puntiTesto(puntiPerSessione(o)).slice(1);

export function Impostazioni({ dati, oggi, installata, prontaOffline, onIndietro, onImporta, onSalva }: Props) {
  const [messaggio, setMessaggio] = useState<Messaggio>(null);
  const [daImportare, setDaImportare] = useState<Dati | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const conferma = useRef<HTMLElement>(null);

  // La richiesta di conferma compare in fondo: la porto in vista.
  useEffect(() => {
    if (daImportare) conferma.current?.scrollIntoView({ block: 'center' });
  }, [daImportare]);
  const attuali = riepilogo(dati);
  const obiettivoOggi = obiettivoAl(dati, oggi);
  const [obiettivo, setObiettivo] = useState(obiettivoOggi);
  const [esitoObiettivo, setEsitoObiettivo] = useState<string | null>(null);

  async function applicaObiettivo() {
    try {
      await onSalva(cambiaObiettivo(dati, obiettivo, oggi));
      setEsitoObiettivo(`Obiettivo aggiornato: ${obiettivo} a settimana. Da oggi ogni allenamento vale ${punti(obiettivo)} punti.`);
    } catch {
      setEsitoObiettivo('Salvataggio non riuscito. Riprova.');
    }
  }

  async function esportaDati() {
    setMessaggio(null);
    try {
      const esito = await esporta(dati, oggi);
      if (esito === 'scaricato') setMessaggio({ tipo: 'info', testo: 'File scaricato.' });
      if (esito === 'condiviso') setMessaggio({ tipo: 'info', testo: 'File esportato.' });
    } catch {
      setMessaggio({ tipo: 'errore', testo: 'Export non riuscito.' });
    }
  }

  async function fileScelto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMessaggio(null);
    const r = await leggiFile(file);
    if (r.ok) setDaImportare(r.dati);
    else setMessaggio({ tipo: 'errore', testo: `File non valido: ${r.errore}.` });
  }

  async function confermaImport() {
    if (!daImportare) return;
    try {
      await onImporta(daImportare);
      setMessaggio({ tipo: 'info', testo: `Dati importati: ${sessioniTesto(daImportare.sessioni.length)}.` });
    } catch {
      setMessaggio({ tipo: 'errore', testo: 'Salvataggio non riuscito. I dati di prima non sono cambiati.' });
    }
    setDaImportare(null);
  }

  const nuovi = daImportare && riepilogo(daImportare);

  return (
    <main className="schermata">
      <header className="testata-secondaria">
        <button className="pulsante-icona" type="button" onClick={onIndietro} aria-label="Torna al coniglio">
          <Indietro />
        </button>
        <h1>Impostazioni</h1>
      </header>

      <section className="card" aria-labelledby="titolo-obiettivo">
        <h2 id="titolo-obiettivo" className="etichetta">Obiettivo settimanale</h2>
        <div className="passi">
          <button
            type="button"
            className="scelta passi__segno"
            aria-label="Un allenamento in meno"
            disabled={obiettivo <= 1}
            onClick={() => {
              setObiettivo((o) => Math.max(1, o - 1));
              setEsitoObiettivo(null);
            }}
          >
            −
          </button>
          <output className="passi__valore" aria-live="polite">
            {obiettivo}
            <small>a settimana</small>
          </output>
          <button
            type="button"
            className="scelta passi__segno"
            aria-label="Un allenamento in più"
            disabled={obiettivo >= 7}
            onClick={() => {
              setObiettivo((o) => Math.min(7, o + 1));
              setEsitoObiettivo(null);
            }}
          >
            +
          </button>
        </div>
        {obiettivo === obiettivoOggi ? (
          <p className="testo-2">
            {esitoObiettivo ?? `Con ${obiettivo} a settimana ogni allenamento vale ${punti(obiettivo)} punti.`}
          </p>
        ) : (
          <div className="anim-comparsa impostazioni__azioni">
            <p className="testo-2">
              Con {obiettivo} a settimana ogni allenamento vale {punti(obiettivo)} punti (ora {punti(obiettivoOggi)}).
              Vale da oggi: il passato non cambia.
            </p>
            <button className="pulsante-principale" type="button" onClick={applicaObiettivo}>
              Imposta {obiettivo} a settimana
            </button>
          </div>
        )}
      </section>

      <section className="card" aria-labelledby="titolo-dati">
        <h2 id="titolo-dati" className="etichetta">Dati</h2>
        <dl className="righe">
          <dt>Sessioni</dt>
          <dd>{attuali.sessioni}</dd>
          <dt>Dal</dt>
          <dd>{dataBreve(attuali.dataInizio)}</dd>
          <dt>Album</dt>
          <dd>{attuali.statiScoperti} / 20</dd>
        </dl>
        <div className="impostazioni__azioni">
          <button className="pulsante-secondario" type="button" onClick={esportaDati}>
            Esporta i dati
          </button>
          <button className="pulsante-secondario" type="button" onClick={() => input.current?.click()}>
            Importa da un file
          </button>
          <input ref={input} type="file" className="solo-lettori" tabIndex={-1} onChange={fileScelto} />
        </div>
        {messaggio && (
          <p className={messaggio.tipo === 'errore' ? 'avviso' : 'testo-2'} role="status">
            {messaggio.testo}
          </p>
        )}
        <p className="testo-3">
          Prima di cambiare telefono o di eliminare l'icona, esporta i dati e salvali su File o iCloud Drive.
        </p>
      </section>

      {nuovi && (
        <section
          ref={conferma}
          className="card impostazioni__conferma" aria-labelledby="titolo-conferma" role="dialog">
          <h2 id="titolo-conferma">Sostituire i dati?</h2>
          <dl className="righe">
            <dt>Sessioni</dt>
            <dd>{nuovi.sessioni}</dd>
            <dt>Dal</dt>
            <dd>{dataBreve(nuovi.dataInizio)}</dd>
            {nuovi.primaSessione && nuovi.ultimaSessione && (
              <>
                <dt>Sessioni dal</dt>
                <dd>{dataBreve(nuovi.primaSessione)}</dd>
                <dt>al</dt>
                <dd>{dataBreve(nuovi.ultimaSessione)}</dd>
              </>
            )}
            <dt>Obiettivo</dt>
            <dd>{nuovi.obiettivo} / settimana</dd>
            <dt>Album</dt>
            <dd>{nuovi.statiScoperti} / 20</dd>
          </dl>
          <p className="testo-2">
            I dati attuali ({sessioniTesto(attuali.sessioni)}) saranno sostituiti da quelli del file.
          </p>
          <div className="impostazioni__azioni">
            <button className="pulsante-principale" type="button" onClick={confermaImport}>
              Sostituisci i dati
            </button>
            <button className="pulsante-secondario" type="button" onClick={() => setDaImportare(null)}>
              Annulla
            </button>
          </div>
        </section>
      )}

      <p className="etichetta diagnostica">
        v{__VERSIONE__} · {installata ? 'App installata' : 'Nel browser'} ·{' '}
        {prontaOffline ? 'Pronta offline' : 'Non ancora offline'}
      </p>
    </main>
  );
}
