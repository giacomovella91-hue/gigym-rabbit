import { useEffect, useState } from 'react';

const query = '(prefers-reduced-motion: reduce)';

/** true se nell'iPhone è attivo "Riduci movimento". */
export function useMenoMovimento(): boolean {
  const [meno, setMeno] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const cambia = () => setMeno(m.matches);
    m.addEventListener('change', cambia);
    return () => m.removeEventListener('change', cambia);
  }, []);
  return meno;
}

/**
 * Un numero che va da `da` ad `a` a scatti, quando `avvia` diventa true.
 * Con `subito` (o con "Riduci movimento") va direttamente ad `a`.
 */
export function useConteggio(da: number, a: number, avvia: boolean, durataMs = 1000, subito = false): number {
  const [valore, setValore] = useState(da);
  useEffect(() => {
    if (!avvia || subito) return;
    const passi = Math.max(1, Math.round(durataMs / 60));
    let i = 0;
    const t = setInterval(() => {
      i++;
      setValore(da + (a - da) * Math.min(1, i / passi));
      if (i >= passi) clearInterval(t);
    }, 60);
    return () => clearInterval(t);
  }, [da, a, avvia, durataMs, subito]);
  return subito ? a : avvia ? valore : da;
}
