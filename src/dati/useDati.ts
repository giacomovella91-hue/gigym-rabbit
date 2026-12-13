import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RisultatoForma } from '../modello/forma';
import { giornoLocale } from '../util/data';
import { aggiornaScoperte } from './album';
import { carica, chiediPersistenza, salva } from './archivio';
import { formaDaDati } from './forma-dati';
import { datiIniziali, type Dati } from './tipi';

export type StatoDati =
  | { fase: 'caricamento' }
  | { fase: 'errore'; messaggio: string }
  | {
      fase: 'pronto';
      dati: Dati;
      /** false finché non c'è niente di salvato: è un'installazione nuova. */
      salvati: boolean;
      oggi: string;
      forma: RisultatoForma;
    };

/** Il giorno di oggi, aggiornato quando l'app torna in primo piano e a mezzanotte. */
function useOggi(): string {
  const [oggi, setOggi] = useState(giornoLocale);
  useEffect(() => {
    const aggiorna = () => setOggi(giornoLocale());
    const visibile = () => document.visibilityState === 'visible' && aggiorna();
    document.addEventListener('visibilitychange', visibile);
    window.addEventListener('focus', aggiorna);
    const timer = setInterval(aggiorna, 60_000);
    return () => {
      document.removeEventListener('visibilitychange', visibile);
      window.removeEventListener('focus', aggiorna);
      clearInterval(timer);
    };
  }, []);
  return oggi;
}

export function useDati(attivo: boolean) {
  const oggi = useOggi();
  const [base, setBase] = useState<
    { fase: 'caricamento' } | { fase: 'errore'; messaggio: string } | { fase: 'pronto'; dati: Dati; salvati: boolean }
  >({ fase: 'caricamento' });
  const coda = useRef(Promise.resolve());

  useEffect(() => {
    if (!attivo) return;
    let annullato = false;
    void chiediPersistenza();
    carica().then(
      (r) => {
        if (annullato) return;
        if (r.esito === 'errore') setBase({ fase: 'errore', messaggio: r.messaggio });
        else if (r.esito === 'vuoto') setBase({ fase: 'pronto', dati: datiIniziali(giornoLocale()), salvati: false });
        else setBase({ fase: 'pronto', dati: r.dati, salvati: true });
      },
      (e: unknown) => !annullato && setBase({ fase: 'errore', messaggio: String(e) }),
    );
    return () => {
      annullato = true;
    };
  }, [attivo]);

  /** Sostituisce i dati e li salva. I salvataggi vanno in fila, nell'ordine. */
  const sostituisci = useCallback((dati: Dati) => {
    setBase({ fase: 'pronto', dati, salvati: true });
    const p = coda.current.then(() => salva(dati));
    coda.current = p.catch(() => undefined);
    return p;
  }, []);

  const forma = useMemo(
    () => (base.fase === 'pronto' ? formaDaDati(base.dati, oggi) : null),
    [base, oggi],
  );

  // L'album si aggiorna a ogni ricalcolo. Finché l'installazione è nuova resta in memoria.
  useEffect(() => {
    if (base.fase !== 'pronto' || !forma) return;
    const scoperte = aggiornaScoperte(base.dati.scoperte, base.dati.formaIniziale, forma.storico);
    if (scoperte === base.dati.scoperte) return;
    const dati = { ...base.dati, scoperte: [...scoperte] };
    if (base.salvati) void sostituisci(dati);
    else setBase({ ...base, dati });
  }, [base, forma, sostituisci]);

  const stato: StatoDati =
    base.fase === 'pronto' && forma ? { ...base, oggi, forma } : base.fase === 'pronto' ? { fase: 'caricamento' } : base;

  return { stato, sostituisci };
}
