import { useState, type FormEvent } from 'react';
import { eliminaSessione, modificaSessione } from '../dati/modifica';
import { registraSessione } from '../dati/registra';
import {
  nuovoId,
  ultimiValoriEsercizio,
  ultimoTipo,
  valoriProposti,
} from '../dati/sessioni';
import { NOMI_TIPO, TIPI, type Dati, type Esercizio, type Sessione, type Tipo } from '../dati/tipi';
import { Indietro } from '../ui/icone';
import { aggiungiGiorni } from '../util/giorni';
import { dataBreve } from '../util/data';
import { formaIntera, leggiNumero, numeroTesto, puntiTesto } from '../util/testi';
import './impostazioni.css';
import './registra.css';

interface Props {
  dati: Dati;
  oggi: string;
  onAnnulla: () => void;
  onSalva: (sessione: Sessione) => Promise<void>;
  /** Sessione da modificare. Senza, è una registrazione nuova. */
  modifica?: Sessione;
  onElimina?: (sessione: Sessione) => Promise<void>;
}

interface RigaEsercizio {
  chiave: string;
  nome: string;
  serie: string;
  ripetizioni: string;
  /** kg salvati in passato: non si mostrano più, ma non si perdono. */
  kg?: number;
}

type SceltaData = 'oggi' | 'ieri' | 'altro';

const DURATA_MIN = 5;
const DURATA_MAX = 600;
const GIORNI_INDIETRO = 365;

function riga(e: Esercizio): RigaEsercizio {
  return {
    chiave: nuovoId(),
    nome: e.nome,
    serie: String(e.serie),
    ripetizioni: String(e.ripetizioni),
    kg: e.kg,
  };
}

// Funzione stabile: React la chiama solo quando il riquadro compare.
const scorriInVista = (el: HTMLElement | null) => {
  el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
};

export function Registra({ dati, oggi, onAnnulla, onSalva, modifica, onElimina }: Props) {
  const ieri = aggiungiGiorni(oggi, -1);
  const tipoIniziale = modifica?.tipo ?? ultimoTipo(dati.sessioni);
  const proposti = valoriProposti(dati.sessioni, tipoIniziale);
  const [tipo, setTipo] = useState<Tipo>(tipoIniziale);
  const [durata, setDurata] = useState(modifica?.durataMin ?? proposti.durataMin);
  const [fatica, setFatica] = useState(modifica?.fatica ?? proposti.fatica);
  const [sceltaData, setSceltaData] = useState<SceltaData>(
    !modifica || modifica.data === oggi ? 'oggi' : modifica.data === ieri ? 'ieri' : 'altro',
  );
  const [altraData, setAltraData] = useState(modifica?.data ?? oggi);
  const [esercizi, setEsercizi] = useState<RigaEsercizio[]>(() => (modifica?.esercizi ?? []).map(riga));
  const [nuovoNome, setNuovoNome] = useState('');
  const [km, setKm] = useState(modifica?.distanzaKm !== undefined ? numeroTesto(modifica.distanzaKm) : '');
  const [note, setNote] = useState(modifica?.note ?? '');
  const [errore, setErrore] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [confermaElimina, setConfermaElimina] = useState(false);
  const [dettagli, setDettagli] = useState(
    !!modifica && (!!modifica.note || modifica.distanzaKm !== undefined || (modifica.esercizi?.length ?? 0) > 0),
  );

  const primoGiorno = aggiungiGiorni(oggi, -GIORNI_INDIETRO);
  const data = sceltaData === 'oggi' ? oggi : sceltaData === 'ieri' ? ieri : altraData;

  function scegliTipo(t: Tipo) {
    setTipo(t);
    if (modifica) return; // in modifica durata e fatica restano quelle salvate
    const v = valoriProposti(dati.sessioni, t);
    setDurata(v.durataMin);
    setFatica(v.fatica);
  }

  function aggiungiEsercizio(nome: string) {
    const pulito = nome.trim().replace(/\s+/g, ' ');
    if (!pulito) return;
    setEsercizi((r) => [...r, riga(ultimiValoriEsercizio(dati.sessioni, pulito))]);
    setNuovoNome('');
  }

  function modificaEsercizio(chiave: string, campo: 'serie' | 'ripetizioni', valore: string) {
    setEsercizi((r) => r.map((e) => (e.chiave === chiave ? { ...e, [campo]: valore } : e)));
  }

  // Anteprima breve: quanto vale questo allenamento, prima di salvarlo.
  const dataValida = data >= primoGiorno && data <= oggi;
  let anteprima: string;
  let nota: string | null = null;
  if (!dataValida) anteprima = 'Scegli un giorno fino a oggi';
  else if (modifica) {
    const m = modificaSessione(dati, { ...modifica, data }, oggi);
    anteprima = `Forma ${formaIntera(m.formaPrima)} → ${formaIntera(m.formaDopo)}`;
  } else {
    const prova = registraSessione(dati, { id: 'anteprima', data, tipo, durataMin: durata, fatica, creataIl: '' }, oggi);
    anteprima = puntiTesto(prova.effetto.delta);
    if (prova.effetto.delta === 0) nota = 'Contano 2 allenamenti al giorno';
    else if (prova.statiSbloccati.length > 0) nota = 'Nuovo stato';
  }
  const effettoEliminazione = modifica ? eliminaSessione(dati, modifica.id, oggi) : null;

  const nomiInLista = new Set(esercizi.map((e) => e.nome.toLocaleLowerCase('it')));
  const catalogo = dati.catalogoEsercizi.filter((n) => !nomiInLista.has(n.toLocaleLowerCase('it')));

  function componi(): Sessione | string {
    if (!dataValida) return 'Scegli un giorno fino a oggi.';
    const s: Sessione = {
      id: modifica?.id ?? nuovoId(),
      data,
      tipo,
      durataMin: durata,
      fatica,
      creataIl: modifica?.creataIl ?? new Date().toISOString(),
    };
    if (tipo === 'corsa' && dettagli) {
      const d = leggiNumero(km);
      if (Number.isNaN(d)) return 'I km non sono un numero valido.';
      if (d !== undefined && d > 0) s.distanzaKm = d;
    }
    if (tipo === 'pesi' && dettagli && esercizi.length > 0) {
      const lista: Esercizio[] = [];
      for (const r of esercizi) {
        const serie = leggiNumero(r.serie);
        const ripetizioni = leggiNumero(r.ripetizioni);
        if (!serie || !Number.isInteger(serie) || !ripetizioni || !Number.isInteger(ripetizioni))
          return `Controlla serie e ripetizioni di ${r.nome}.`;
        const e: Esercizio = { nome: r.nome, serie, ripetizioni };
        if (r.kg !== undefined) e.kg = r.kg;
        lista.push(e);
      }
      s.esercizi = lista;
    }
    if (dettagli && note.trim()) s.note = note.trim();
    return s;
  }

  async function salva(e: FormEvent) {
    e.preventDefault();
    if (salvando) return;
    const s = componi();
    if (typeof s === 'string') {
      setErrore(s);
      return;
    }
    setErrore(null);
    setSalvando(true);
    try {
      await onSalva(s);
    } catch {
      setErrore('Salvataggio non riuscito. Riprova.');
      setSalvando(false);
    }
  }

  return (
    <main className="schermata">
      <header className="testata-secondaria">
        <button className="pulsante-icona" type="button" onClick={onAnnulla} aria-label="Annulla e torna indietro">
          <Indietro />
        </button>
        <h1>{modifica ? 'Modifica allenamento' : 'Registra allenamento'}</h1>
      </header>

      <form className="registra__modulo" onSubmit={salva}>
        <section className="registra__sezione" aria-labelledby="t-tipo">
          <h2 id="t-tipo" className="etichetta">Tipo</h2>
          <div className="scelte registra__tipi">
            {TIPI.map((t) => (
              <button key={t} type="button" className="scelta" aria-pressed={tipo === t} onClick={() => scegliTipo(t)}>
                {NOMI_TIPO[t]}
              </button>
            ))}
          </div>
        </section>

        <section className="registra__sezione" aria-labelledby="t-data">
          <h2 id="t-data" className="etichetta">Giorno</h2>
          <div className="scelte registra__date">
            <button type="button" className="scelta" aria-pressed={sceltaData === 'oggi'} onClick={() => setSceltaData('oggi')}>
              Oggi
            </button>
            <button type="button" className="scelta" aria-pressed={sceltaData === 'ieri'} onClick={() => setSceltaData('ieri')}>
              Ieri
            </button>
            <button type="button" className="scelta" aria-pressed={sceltaData === 'altro'} onClick={() => setSceltaData('altro')}>
              Altro
            </button>
          </div>
          {sceltaData === 'altro' && (
            <input
              className="campo"
              type="date"
              aria-label="Giorno dell'allenamento"
              min={primoGiorno}
              max={oggi}
              value={altraData}
              onChange={(e) => setAltraData(e.target.value)}
            />
          )}
        </section>

        <section className="registra__sezione" aria-labelledby="t-durata">
          <h2 id="t-durata" className="etichetta">Durata</h2>
          <div className="passi">
            <button
              type="button"
              className="scelta passi__segno"
              aria-label="5 minuti in meno"
              disabled={durata <= DURATA_MIN}
              onClick={() => setDurata((d) => Math.max(DURATA_MIN, d - 5))}
            >
              −
            </button>
            <output className="passi__valore" aria-live="polite">
              {durata}
              <small>min</small>
            </output>
            <button
              type="button"
              className="scelta passi__segno"
              aria-label="5 minuti in più"
              disabled={durata >= DURATA_MAX}
              onClick={() => setDurata((d) => Math.min(DURATA_MAX, d + 5))}
            >
              +
            </button>
          </div>
        </section>

        <section className="registra__sezione" aria-labelledby="t-fatica">
          <h2 id="t-fatica" className="etichetta">Fatica</h2>
          <div className="scelte registra__fatica" role="radiogroup" aria-labelledby="t-fatica">
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                className="scelta"
                aria-checked={fatica === n}
                onClick={() => setFatica(n)}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="registra__legenda">
            <span className="etichetta">1 leggera</span>
            <span className="etichetta">10 massima</span>
          </div>
        </section>

        <button
          type="button"
          className="registra__dettagli"
          aria-expanded={dettagli}
          onClick={() => setDettagli((d) => !d)}
        >
          <span>{tipo === 'pesi' ? 'Esercizi e note' : tipo === 'corsa' ? 'Km e note' : 'Note'}</span>
          <span aria-hidden="true">{dettagli ? '−' : '+'}</span>
        </button>

        {dettagli && (
          <div className="registra__sezione anim-comparsa" style={{ gap: 24 }}>
          {tipo === 'pesi' && (
            <section className="registra__sezione" aria-labelledby="t-esercizi">
              <h2 id="t-esercizi" className="etichetta">Esercizi</h2>
              {esercizi.map((r) => (
                <div key={r.chiave} className="esercizio">
                  <div className="esercizio__testa">
                    <span className="esercizio__nome">{r.nome}</span>
                    <button
                      type="button"
                      className="pulsante-icona"
                      aria-label={`Togli ${r.nome}`}
                      onClick={() => setEsercizi((l) => l.filter((x) => x.chiave !== r.chiave))}
                    >
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
                        <path d="M6 6l12 12M18 6L6 18" />
                      </svg>
                    </button>
                  </div>
                  <div className="esercizio__campi">
                    <label>
                      <span className="etichetta">Serie</span>
                      <input className="campo campo--numero" inputMode="numeric" value={r.serie}
                        onChange={(e) => modificaEsercizio(r.chiave, 'serie', e.target.value)} />
                    </label>
                    <label>
                      <span className="etichetta">Ripetizioni</span>
                      <input className="campo campo--numero" inputMode="numeric" value={r.ripetizioni}
                        onChange={(e) => modificaEsercizio(r.chiave, 'ripetizioni', e.target.value)} />
                    </label>
                  </div>
                </div>
              ))}
              {catalogo.length > 0 && (
                <div className="catalogo" aria-label="I tuoi esercizi">
                  {catalogo.map((n) => (
                    <button key={n} type="button" className="scelta" onClick={() => aggiungiEsercizio(n)}>
                      + {n}
                    </button>
                  ))}
                </div>
              )}
              <div className="registra__nuovo">
                <input
                  className="campo"
                  placeholder="Nuovo esercizio"
                  aria-label="Nome di un nuovo esercizio"
                  value={nuovoNome}
                  enterKeyHint="done"
                  onChange={(e) => setNuovoNome(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      aggiungiEsercizio(nuovoNome);
                    }
                  }}
                />
                <button type="button" className="pulsante-secondario" onClick={() => aggiungiEsercizio(nuovoNome)}>
                  Aggiungi
                </button>
              </div>
            </section>
          )}

          {tipo === 'corsa' && (
            <section className="registra__sezione">
              <label className="registra__sezione">
                <span className="etichetta">Km</span>
                <input className="campo campo--numero" inputMode="decimal" value={km} placeholder="—"
                  onChange={(e) => setKm(e.target.value)} />
              </label>
            </section>
          )}

          <label className="registra__sezione">
            <span className="etichetta">Note</span>
            <textarea className="campo" value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          </div>
        )}

        <p className="registra__anteprima" aria-live="polite">
          <span className="registra__punti">{anteprima}</span>
          {nota && <span className="etichetta">{nota}</span>}
        </p>

        {errore && (
          <p className="registra__errore" role="alert">
            {errore}
          </p>
        )}

        <button className="pulsante-principale" type="submit" disabled={salvando}>
          {modifica ? 'Salva le modifiche' : 'Salva e nutri il coniglio'}
        </button>
      </form>

      {modifica && onElimina && effettoEliminazione && (
        confermaElimina ? (
          <section
            ref={scorriInVista}
            className="card impostazioni__conferma anim-comparsa"
            role="dialog"
            aria-labelledby="t-elimina"
          >
            <h2 id="t-elimina">Eliminare l'allenamento del {dataBreve(modifica.data)}?</h2>
            <p className="testo-2">
              Forma {formaIntera(effettoEliminazione.formaPrima)} → {formaIntera(effettoEliminazione.formaDopo)}
            </p>
            <div className="impostazioni__azioni">
              <button
                className="pulsante-secondario registra__elimina"
                type="button"
                disabled={salvando}
                onClick={async () => {
                  setSalvando(true);
                  try {
                    await onElimina(modifica);
                  } catch {
                    setErrore('Eliminazione non riuscita. Riprova.');
                    setSalvando(false);
                  }
                }}
              >
                Elimina
              </button>
              <button className="pulsante-secondario" type="button" onClick={() => setConfermaElimina(false)}>
                Annulla
              </button>
            </div>
          </section>
        ) : (
          <button className="pulsante-secondario registra__elimina" type="button" onClick={() => setConfermaElimina(true)}>
            Elimina allenamento
          </button>
        )
      )}
    </main>
  );
}
