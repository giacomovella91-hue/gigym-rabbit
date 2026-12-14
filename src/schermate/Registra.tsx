import { useEffect, useRef, useState } from 'react';
import { eliminaSessione, modificaSessione } from '../dati/modifica';
import { registraSessione } from '../dati/registra';
import { nuovoId, ultimiValoriEsercizio, ultimoTipo, valoriProposti } from '../dati/sessioni';
import { NOMI_TIPO, TIPI, type Dati, type Esercizio, type Sessione, type Tipo } from '../dati/tipi';
import { Chiudi, Indietro } from '../ui/icone';
import { dataBreve } from '../util/data';
import { aggiungiGiorni } from '../util/giorni';
import { formaIntera, leggiNumero, numeroTesto, puntiTesto } from '../util/testi';
import './registra.css';

interface Props {
  dati: Dati;
  oggi: string;
  onChiudi: () => void;
  onSalva: (sessione: Sessione) => Promise<void>;
  /** Sessione da modificare: si parte dal riepilogo. Senza, è una registrazione nuova. */
  modifica?: Sessione;
  onElimina?: (sessione: Sessione) => Promise<void>;
}

type Passo = 'tipo' | 'giorno' | 'durata' | 'fatica' | 'esercizi' | 'km' | 'riepilogo';

const DOMANDE: Record<Passo, string> = {
  tipo: 'Che allenamento?',
  giorno: 'Quando?',
  durata: 'Quanto è durato?',
  fatica: 'Quanto è stato faticoso?',
  esercizi: 'Che esercizi?',
  km: 'Quanti km?',
  riepilogo: 'Riepilogo',
};

const passiPer = (tipo: Tipo): Passo[] => [
  'tipo',
  'giorno',
  'durata',
  'fatica',
  ...(tipo === 'pesi' ? (['esercizi'] as const) : tipo === 'corsa' ? (['km'] as const) : []),
  'riepilogo',
];

interface RigaEsercizio {
  chiave: string;
  nome: string;
  serie: string;
  ripetizioni: string;
  /** Facoltativi: vuoto se a corpo libero. */
  kg: string;
}

const riga = (e: Esercizio): RigaEsercizio => ({
  chiave: nuovoId(),
  nome: e.nome,
  serie: String(e.serie),
  ripetizioni: String(e.ripetizioni),
  kg: e.kg === undefined ? '' : numeroTesto(e.kg),
});

const DURATA_MIN = 5;
const DURATA_MAX = 600;
const GIORNI_INDIETRO = 365;

/** Registrazione a passi, in un pannello che sale dal basso. Una domanda alla volta. */
export function Registra({ dati, oggi, onChiudi, onSalva, modifica, onElimina }: Props) {
  const ieri = aggiungiGiorni(oggi, -1);
  const primoGiorno = aggiungiGiorni(oggi, -GIORNI_INDIETRO);
  const tipoIniziale = modifica?.tipo ?? ultimoTipo(dati.sessioni);
  const proposti = valoriProposti(dati.sessioni, tipoIniziale);

  const [passo, setPasso] = useState<Passo>(modifica ? 'riepilogo' : 'tipo');
  // Dopo aver visto il riepilogo, ogni passo torna lì.
  const [vistoRiepilogo, setVistoRiepilogo] = useState(!!modifica);
  const [tipo, setTipo] = useState<Tipo>(tipoIniziale);
  const [data, setData] = useState(modifica?.data ?? oggi);
  const [altroGiorno, setAltroGiorno] = useState(!!modifica && modifica.data !== oggi && modifica.data !== ieri);
  const [durata, setDurata] = useState(modifica?.durataMin ?? proposti.durataMin);
  const [fatica, setFatica] = useState(modifica?.fatica ?? proposti.fatica);
  const [esercizi, setEsercizi] = useState<RigaEsercizio[]>(() => (modifica?.esercizi ?? []).map(riga));
  const [nuovoNome, setNuovoNome] = useState('');
  const [km, setKm] = useState(modifica?.distanzaKm !== undefined ? numeroTesto(modifica.distanzaKm) : '');
  const [errore, setErrore] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [confermaElimina, setConfermaElimina] = useState(false);

  const passi = passiPer(tipo);
  const indice = passi.indexOf(passo);
  const domanda = useRef<HTMLHeadingElement>(null);

  // A ogni passo il lettore di schermo parte dalla domanda.
  useEffect(() => {
    domanda.current?.focus({ preventScroll: true });
  }, [passo]);

  // Alla chiusura il focus torna dove era (es. il pulsante Registra).
  useEffect(() => {
    const prima = document.activeElement as HTMLElement | null;
    return () => prima?.focus?.({ preventScroll: true });
  }, []);

  // Niente scorrimento della pagina sotto il pannello; Esc chiude.
  useEffect(() => {
    const prima = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const tasto = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onChiudi();
    };
    window.addEventListener('keydown', tasto);
    return () => {
      document.body.style.overflow = prima;
      window.removeEventListener('keydown', tasto);
    };
  }, [onChiudi]);

  function vai(p: Passo) {
    setErrore(null);
    setConfermaElimina(false);
    if (p === 'riepilogo') setVistoRiepilogo(true);
    setPasso(p);
  }

  /** Al passo dopo, o al riepilogo se l'ha già visto. */
  function avanti(dopoTipo: Tipo = tipo) {
    if (vistoRiepilogo) return vai('riepilogo');
    const lista = passiPer(dopoTipo);
    vai(lista[lista.indexOf(passo) + 1]);
  }

  function indietro() {
    if (passo !== 'riepilogo' && vistoRiepilogo) vai('riepilogo');
    else if (indice > 0) vai(passi[indice - 1]);
  }

  function scegliTipo(t: Tipo) {
    if (!modifica && t !== tipo) {
      const v = valoriProposti(dati.sessioni, t);
      setDurata(v.durataMin);
      setFatica(v.fatica);
    }
    setTipo(t);
    avanti(t);
  }

  function aggiungiEsercizio(nome: string) {
    const pulito = nome.trim().replace(/\s+/g, ' ');
    if (!pulito) return;
    setEsercizi((r) => [...r, riga(ultimiValoriEsercizio(dati.sessioni, pulito))]);
    setNuovoNome('');
  }

  function modificaEsercizio(chiave: string, campo: 'serie' | 'ripetizioni' | 'kg', valore: string) {
    setEsercizi((r) => r.map((e) => (e.chiave === chiave ? { ...e, [campo]: valore } : e)));
  }

  const dataValida = data >= primoGiorno && data <= oggi;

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
    if (tipo === 'corsa') {
      const d = leggiNumero(km);
      if (Number.isNaN(d)) return 'I km non sono un numero valido.';
      if (d !== undefined && d > 0) s.distanzaKm = d;
    }
    if (tipo === 'pesi' && esercizi.length > 0) {
      const lista: Esercizio[] = [];
      for (const r of esercizi) {
        const serie = leggiNumero(r.serie);
        const ripetizioni = leggiNumero(r.ripetizioni);
        if (!serie || !Number.isInteger(serie) || !ripetizioni || !Number.isInteger(ripetizioni))
          return `Controlla serie e ripetizioni di ${r.nome}.`;
        const kg = leggiNumero(r.kg);
        if (Number.isNaN(kg)) return `Controlla i kg di ${r.nome}.`;
        const e: Esercizio = { nome: r.nome, serie, ripetizioni };
        if (kg !== undefined && kg > 0) e.kg = kg;
        lista.push(e);
      }
      s.esercizi = lista;
    }
    if (modifica?.note) s.note = modifica.note; // le note non si scrivono più, ma quelle vecchie restano
    return s;
  }

  async function salva() {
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

  async function elimina() {
    if (!modifica || !onElimina) return;
    setSalvando(true);
    try {
      await onElimina(modifica);
    } catch {
      setErrore('Eliminazione non riuscita. Riprova.');
      setSalvando(false);
    }
  }

  // Quanto vale, mostrato nel riepilogo.
  let valore = '';
  let notaValore: string | null = null;
  if (passo === 'riepilogo' && dataValida) {
    if (modifica) {
      const m = modificaSessione(dati, { ...modifica, data }, oggi);
      const [x, y] = [formaIntera(m.formaPrima), formaIntera(m.formaDopo)];
      if (x !== y) valore = `Forma ${x} → ${y}`;
    } else {
      const prova = registraSessione(dati, { id: 'anteprima', data, tipo, durataMin: durata, fatica, creataIl: '' }, oggi);
      valore = prova.effetto.delta === 0 ? '' : puntiTesto(prova.effetto.delta);
      if (prova.effetto.delta === 0) notaValore = 'Giorno già contato';
      else if (prova.statiSbloccati.length > 0) notaValore = 'Nuovo stato';
    }
  }

  const giornoTesto = data === oggi ? 'Oggi' : data === ieri ? 'Ieri' : dataBreve(data);
  const effettoEliminazione = modifica && confermaElimina ? eliminaSessione(dati, modifica.id, oggi) : null;
  const nomiInLista = new Set(esercizi.map((e) => e.nome.toLocaleLowerCase('it')));
  const catalogo = dati.catalogoEsercizi.filter((n) => !nomiInLista.has(n.toLocaleLowerCase('it')));
  const passiNumerati = passi.filter((p) => p !== 'riepilogo');

  let contenuto;
  switch (passo) {
    case 'tipo':
      contenuto = (
        <div className="scelte registra__tipi">
          {TIPI.map((t) => (
            <button key={t} type="button" className="scelta registra__grande" aria-pressed={tipo === t} onClick={() => scegliTipo(t)}>
              {NOMI_TIPO[t]}
            </button>
          ))}
        </div>
      );
      break;
    case 'giorno':
      contenuto = (
        <>
          <div className="scelte registra__date">
            <button
              type="button"
              className="scelta registra__grande"
              aria-pressed={!altroGiorno && data === oggi}
              onClick={() => {
                setAltroGiorno(false);
                setData(oggi);
                avanti();
              }}
            >
              Oggi
            </button>
            <button
              type="button"
              className="scelta registra__grande"
              aria-pressed={!altroGiorno && data === ieri}
              onClick={() => {
                setAltroGiorno(false);
                setData(ieri);
                avanti();
              }}
            >
              Ieri
            </button>
            <button type="button" className="scelta registra__grande" aria-pressed={altroGiorno} onClick={() => setAltroGiorno(true)}>
              Altro
            </button>
          </div>
          {altroGiorno && (
            <>
              <input
                className="campo"
                type="date"
                aria-label="Giorno dell'allenamento"
                min={primoGiorno}
                max={oggi}
                value={data}
                onChange={(e) => setData(e.target.value)}
              />
              <button className="pulsante-principale" type="button" disabled={!dataValida} onClick={() => avanti()}>
                Avanti
              </button>
            </>
          )}
        </>
      );
      break;
    case 'durata':
      contenuto = (
        <>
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
            <output className="passi__valore registra__valore" aria-live="polite">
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
          <button className="pulsante-principale" type="button" onClick={() => avanti()}>
            Avanti
          </button>
        </>
      );
      break;
    case 'fatica':
      contenuto = (
        <>
          <div className="scelte registra__fatica" role="radiogroup" aria-label="Fatica da 1 a 10">
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                className="scelta registra__grande"
                aria-checked={fatica === n}
                onClick={() => {
                  setFatica(n);
                  avanti();
                }}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="registra__legenda">
            <span className="etichetta">1 leggera</span>
            <span className="etichetta">10 massima</span>
          </div>
        </>
      );
      break;
    case 'esercizi':
      contenuto = (
        <>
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
                  <Chiudi />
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
                <label>
                  <span className="etichetta">Kg</span>
                  <input className="campo campo--numero" inputMode="decimal" value={r.kg} placeholder="—"
                    onChange={(e) => modificaEsercizio(r.chiave, 'kg', e.target.value)} />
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
          <button className="pulsante-principale" type="button" onClick={() => avanti()}>
            {esercizi.length === 0 ? 'Salta' : 'Avanti'}
          </button>
        </>
      );
      break;
    case 'km':
      contenuto = (
        <>
          <input
            className="campo campo--numero registra__km"
            inputMode="decimal"
            aria-label="Km"
            value={km}
            placeholder="—"
            onChange={(e) => setKm(e.target.value)}
          />
          <button className="pulsante-principale" type="button" onClick={() => avanti()}>
            {km.trim() === '' ? 'Salta' : 'Avanti'}
          </button>
        </>
      );
      break;
    default: {
      const righe: { passo: Passo; nome: string; valore: string }[] = [
        { passo: 'tipo', nome: 'Tipo', valore: NOMI_TIPO[tipo] },
        { passo: 'giorno', nome: 'Giorno', valore: giornoTesto },
        { passo: 'durata', nome: 'Durata', valore: `${durata} min` },
        { passo: 'fatica', nome: 'Fatica', valore: `${fatica} / 10` },
      ];
      if (tipo === 'pesi')
        righe.push({ passo: 'esercizi', nome: 'Esercizi', valore: esercizi.length === 0 ? '—' : String(esercizi.length) });
      if (tipo === 'corsa') righe.push({ passo: 'km', nome: 'Km', valore: km.trim() === '' ? '—' : km.trim() });
      contenuto = (
        <>
          <ul className="riepilogo">
            {righe.map((r) => (
              <li key={r.passo}>
                <button type="button" className="riepilogo__riga" onClick={() => vai(r.passo)}>
                  <span className="testo-2">{r.nome}</span>
                  <span>{r.valore}</span>
                  <span className="riepilogo__freccia" aria-hidden="true">›</span>
                </button>
              </li>
            ))}
          </ul>
          {(valore || notaValore) && (
            <p className="registra__anteprima" aria-live="polite">
              {valore && <span className="registra__punti">{valore}</span>}
              {notaValore && <span className="etichetta">{notaValore}</span>}
            </p>
          )}
          {errore && (
            <p className="registra__errore" role="alert">
              {errore}
            </p>
          )}
          <button className="pulsante-principale" type="button" disabled={salvando} onClick={salva}>
            {modifica ? 'Salva le modifiche' : 'Salva e nutri il coniglio'}
          </button>
          {modifica &&
            onElimina &&
            (effettoEliminazione ? (
              <div className="registra__conferma anim-comparsa" role="group" aria-label="Conferma eliminazione">
                <p>
                  Eliminare? Forma {formaIntera(effettoEliminazione.formaPrima)} → {formaIntera(effettoEliminazione.formaDopo)}
                </p>
                <div className="registra__conferma-azioni">
                  <button className="pulsante-secondario registra__elimina" type="button" disabled={salvando} onClick={elimina}>
                    Elimina
                  </button>
                  <button className="pulsante-secondario" type="button" onClick={() => setConfermaElimina(false)}>
                    Annulla
                  </button>
                </div>
              </div>
            ) : (
              <button className="pulsante-secondario registra__elimina" type="button" onClick={() => setConfermaElimina(true)}>
                Elimina allenamento
              </button>
            ))}
        </>
      );
    }
  }

  const puoTornare = passo !== 'riepilogo' ? indice > 0 || vistoRiepilogo : !modifica;

  return (
    <div className="foglio" role="dialog" aria-modal="true" aria-labelledby="t-passo">
      <div className="foglio__sfondo" onClick={onChiudi} />
      <section className="foglio__pannello">
        <header className="foglio__testa">
          {puoTornare ? (
            <button className="pulsante-icona" type="button" onClick={indietro} aria-label="Passo precedente">
              <Indietro />
            </button>
          ) : (
            <span className="foglio__vuoto" />
          )}
          <ol className="foglio__passi" aria-label={passo === 'riepilogo' ? 'Riepilogo' : `Passo ${indice + 1} di ${passiNumerati.length}`}>
            {passiNumerati.map((p, i) => (
              <li
                key={p}
                className={passo === 'riepilogo' || i <= indice ? 'foglio__passo foglio__passo--fatto' : 'foglio__passo'}
              />
            ))}
          </ol>
          <button className="pulsante-icona" type="button" onClick={onChiudi} aria-label="Chiudi">
            <Chiudi />
          </button>
        </header>
        <div key={passo} className="foglio__corpo anim-comparsa">
          <h2 id="t-passo" ref={domanda} tabIndex={-1} className="foglio__domanda">
            {modifica && passo === 'riepilogo' ? 'Modifica allenamento' : DOMANDE[passo]}
          </h2>
          {contenuto}
        </div>
      </section>
    </div>
  );
}
