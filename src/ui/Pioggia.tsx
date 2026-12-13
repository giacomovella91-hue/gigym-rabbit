import { useMemo } from 'react';

const COLORI = ['var(--oro)', 'var(--oro-chiaro)', 'var(--argento)'];

/** Pioggia di quadratini oro e argento. */
export function Pioggia({ quanti = 26 }: { quanti?: number }) {
  const q = useMemo(
    () =>
      Array.from({ length: quanti }, (_, i) => ({
        sinistra: Math.round(Math.random() * 96),
        ritardo: Math.round(Math.random() * 500),
        durata: 1100 + Math.round(Math.random() * 600),
        colore: COLORI[i % COLORI.length],
        lato: i % 4 === 0 ? 8 : 6,
      })),
    [quanti],
  );
  return (
    <div className="pioggia" aria-hidden="true">
      {q.map((x, i) => (
        <span
          key={i}
          className="pioggia__q"
          style={{
            left: `${x.sinistra}%`,
            width: x.lato,
            height: x.lato,
            background: x.colore,
            animationDelay: `${x.ritardo}ms`,
            animationDuration: `${x.durata}ms`,
          }}
        />
      ))}
    </div>
  );
}
