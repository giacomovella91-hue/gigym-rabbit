import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { esporta, leggiFile } from '../dati/file';
import { cambiaObiettivo, periodoTemporaneo, ricomincia } from '../dati/modifica';
import { obiettivoAl } from '../dati/sessioni';
import { riepilogo } from '../dati/scambio';
import { cancellaVista } from '../dati/vista';
import type { Dati } from '../dati/tipi';
import { SceltaObiettivo, type Valori } from '../ui/SceltaObiettivo';
import { dataBreve } from '../util/data';
import { aggiungiGiorni } from '../util/giorni';
import '../ui/componenti.css';
import './impostazioni.css';

interface Props {
  dati: Dati;
  oggi: string;
  installata: boolean;
  prontaOffline: boolean;
  onImporta: (dati: Dati) => Promise<void>;
  onSalva: (dati: Dati) => Promise<void>;
}

type Messaggio = { tipo: 'info' | 'errore'; testo: string } | null;

const sessioniTesto = (n: number) => (n === 1 ? '1 sessione' : `${n} sessioni`);

export function Impostazioni({ dati, oggi, installata, prontaOffline, onImporta, onSalva }: Props) {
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
  const [obiettivo, setObiettivo] = useState<Valori>({ corsa: obiettivoOggi.corsa, palestra: obiettivoOggi.palestra });
  const [esitoObiettivo, setEsitoObiettivo] = useState<string | null>(null);
  const cambiato = obiettivo.corsa !== obiettivoOggi.corsa || obiettivo.palestra !== obiettivoOggi.palestra;
  const periodo = periodoTemporaneo(dati, oggi);
  // Per un periodo (es. un infortunio): poi torna da solo l'obiettivo abituale.
  const [temporaneo, setTemporaneo] = useState(false);
  const [fino, setFino] = useState(aggiungiGiorni(oggi, 20));
  const finoMax = aggiungiGiorni(oggi, 180);
  const finoValido = fino >= oggi && fino <= finoMax;

  async function applicaObiettivo(nuovo = obiettivo, finoAl = temporaneo ? fino : undefined) {
    try {
      await onSalva(cambiaObiettivo(dati, nuovo, oggi, finoAl));
      setObiettivo({ corsa: nuovo.corsa, palestra: nuovo.palestra });
      setTemporaneo(false);
      setEsitoObiettivo('Salvato.');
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

  const [confermaAzzera, setConfermaAzzera] = useState(false);
  const [esitoAzzera, setEsitoAzzera] = useState<string | null>(null);
  async function azzera() {
    try {
      await onSalva(ricomincia(dati, oggi));
      cancellaVista();
      setConfermaAzzera(false);
      setEsitoAzzera('Fatto. Il coniglio riparte da oggi.');
    } catch {
      setEsitoAzzera('Non riuscito. I dati non sono cambiati.');
    }
  }

  return (
    <main className="schermata">
      <header className="testata-secondaria">
        <h1>Impostazioni</h1>
      </header>

      <section className="card" aria-labelledby="titolo-obiettivo">
        <h2 id="titolo-obiettivo" className="etichetta">Obiettivo a settimana</h2>
        <SceltaObiettivo
          valori={obiettivo}
          onCambia={(v) => {
            setObiettivo(v);
            setEsitoObiettivo(null);
          }}
        />
        {cambiato ? (
          <div className="obiettivo__salva anim-comparsa">
            <div className="scelte obiettivo__durata" role="group" aria-label="Per quanto tempo">
              <button type="button" className="scelta" aria-pressed={!temporaneo} onClick={() => setTemporaneo(false)}>
                Da oggi
              </button>
              <button type="button" className="scelta" aria-pressed={temporaneo} onClick={() => setTemporaneo(true)}>
                Per un periodo
              </button>
            </div>
            {temporaneo && (
              <label className="obiettivo__fino">
                <span className="etichetta">Fino al</span>
                <input className="campo" type="date" min={oggi} max={finoMax} value={fino} onChange={(e) => setFino(e.target.value)} />
              </label>
            )}
            <button
              className="pulsante-principale"
              type="button"
              disabled={temporaneo && !finoValido}
              onClick={() => applicaObiettivo()}
            >
              Salva
            </button>
          </div>
        ) : (
          <>
            {periodo && (
              <div className="obiettivo__periodo">
                <p className="testo-2">
                  Fino al {dataBreve(periodo.fino)}, poi corsa {periodo.poi.corsa} · palestra {periodo.poi.palestra}
                </p>
                <button className="pulsante-secondario" type="button" onClick={() => applicaObiettivo(periodo.poi, undefined)}>
                  Torna subito
                </button>
              </div>
            )}
            {esitoObiettivo && (
              <p className="testo-2" role="status">
                {esitoObiettivo}
              </p>
            )}
          </>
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
        <p className="testo-3">Prima di cambiare telefono, esporta i dati.</p>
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
            <dd>
              corsa {nuovi.obiettivo.corsa} · palestra {nuovi.obiettivo.palestra}
            </dd>
            <dt>Album</dt>
            <dd>{nuovi.statiScoperti} / 20</dd>
          </dl>
          <p className="testo-2">I dati attuali ({sessioniTesto(attuali.sessioni)}) saranno sostituiti.</p>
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

      <details className="card avanzate">
        <summary className="etichetta">Avanzate</summary>
        {confermaAzzera ? (
          <div className="impostazioni__azioni anim-comparsa" role="group" aria-label="Conferma">
            <p>
              Cancellare {sessioniTesto(attuali.sessioni)}, esercizi salvati e album? Non si può annullare.
            </p>
            <button className="pulsante-secondario avanzate__pericolo" type="button" onClick={azzera}>
              Cancella tutto
            </button>
            <button className="pulsante-secondario" type="button" onClick={() => setConfermaAzzera(false)}>
              Annulla
            </button>
          </div>
        ) : (
          <button
            className="pulsante-secondario avanzate__pericolo"
            type="button"
            onClick={() => {
              setEsitoAzzera(null);
              setConfermaAzzera(true);
            }}
          >
            Ricomincia da zero
          </button>
        )}
        {esitoAzzera && (
          <p className="testo-2" role="status">
            {esitoAzzera}
          </p>
        )}
      </details>

      <p className="etichetta diagnostica">
        v{__VERSIONE__} · {installata ? 'App installata' : 'Nel browser'} ·{' '}
        {prontaOffline ? 'Pronta offline' : 'Non ancora offline'}
      </p>
    </main>
  );
}
