import type { Settimana, PerTipo } from '../dati/statistiche';
import { NOMI_TIPO } from '../dati/tipi';
import type { GiornoStorico } from '../modello/forma';
import { daGiornoLocale } from '../util/data';
import './grafici.css';

const breve = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short' });
const dataCorta = (s: string) => breve.format(daGiornoLocale(s));

const L = 320;
const H = 150;
const M = { sx: 26, dx: 6, su: 8, giu: 18 };

/** Curva della forma, con la fascia dello stato attuale e un punto per ogni giorno di allenamento. */
export function GraficoForma({
  punti,
  giorniAllenati,
  livello,
}: {
  punti: GiornoStorico[];
  giorniAllenati: ReadonlySet<string>;
  livello: number;
}) {
  if (punti.length < 2) return <p className="testo-2">Servono almeno due giorni per disegnare la curva.</p>;
  const forme = punti.map((p) => p.forma);
  const min = Math.max(0, Math.floor((Math.min(...forme) - 5) / 5) * 5);
  const max = Math.min(100, Math.ceil((Math.max(...forme) + 5) / 5) * 5);
  const x = (i: number) => M.sx + (i / (punti.length - 1)) * (L - M.sx - M.dx);
  const y = (f: number) => M.su + (1 - (f - min) / (max - min || 1)) * (H - M.su - M.giu);
  const linea = punti.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.forma).toFixed(1)}`).join(' ');
  const fasciaDa = Math.max(min, (livello - 1) * 5);
  const fasciaA = Math.min(max, livello * 5);
  const righe = [];
  for (let f = min; f <= max; f += max - min > 30 ? 10 : 5) righe.push(f);
  const ultimo = punti[punti.length - 1];

  return (
    <svg className="grafico" viewBox={`0 0 ${L} ${H}`} role="img" aria-label={`Forma negli ultimi ${punti.length} giorni: oggi ${Math.floor(ultimo.forma)}`}>
      {fasciaA > fasciaDa && (
        <rect className="grafico__fascia" x={M.sx} width={L - M.sx - M.dx} y={y(fasciaA)} height={y(fasciaDa) - y(fasciaA)} />
      )}
      {righe.map((f) => (
        <g key={f}>
          <line className="grafico__griglia" x1={M.sx} x2={L - M.dx} y1={y(f)} y2={y(f)} />
          <text x={M.sx - 4} y={y(f) + 3} textAnchor="end">
            {f}
          </text>
        </g>
      ))}
      <path className="grafico__linea" d={linea} pathLength={1} />
      {punti.map((p, i) =>
        giorniAllenati.has(p.data) ? (
          <rect
            key={p.data}
            className="grafico__punto"
            x={x(i) - 2.5}
            y={y(p.forma) - 2.5}
            width={5}
            height={5}
            style={{ animationDelay: `${300 + (i / punti.length) * 900}ms` }}
          />
        ) : null,
      )}
      <text x={M.sx} y={H - 4}>
        {dataCorta(punti[0].data)}
      </text>
      <text x={L - M.dx} y={H - 4} textAnchor="end">
        oggi
      </text>
    </svg>
  );
}

/** Allenamenti per settimana, con l'obiettivo di ogni settimana. */
export function GraficoSettimane({ settimane }: { settimane: Settimana[] }) {
  const max = Math.max(4, ...settimane.map((s) => Math.max(s.fatte, s.obiettivo)));
  const largo = (L - M.dx) / settimane.length;
  const alto = H - M.su - M.giu - 12;
  const y = (v: number) => M.su + 12 + (1 - v / max) * alto;
  return (
    <svg className="grafico" viewBox={`0 0 ${L} ${H}`} role="img" aria-label="Allenamenti per settimana contro l'obiettivo">
      <line className="grafico__griglia" x1={0} x2={L} y1={y(0)} y2={y(0)} />
      {settimane.map((s, i) => {
        const cx = i * largo + largo / 2;
        const w = Math.min(22, largo - 12);
        return (
          <g key={s.lunedi}>
            {s.fatte > 0 && (
              <rect
                className={`grafico__colonna${s.fatte >= s.obiettivo ? ' grafico__colonna--fatto' : ''}`}
                x={cx - w / 2}
                y={y(s.fatte)}
                width={w}
                height={y(0) - y(s.fatte)}
                style={{ animationDelay: `${i * 70}ms` }}
              />
            )}
            <line className="grafico__obiettivo" x1={cx - largo / 2 + 4} x2={cx + largo / 2 - 4} y1={y(s.obiettivo)} y2={y(s.obiettivo)} />
            <text x={cx} y={y(s.fatte) - 5} textAnchor="middle" style={{ fill: 'var(--testo)' }}>
              {s.fatte}
            </text>
            <text x={cx} y={H - 4} textAnchor="middle">
              {i === settimane.length - 1 ? 'ora' : dataCorta(s.lunedi).replace(' ', ' ')}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function BarrePerTipo({ dati }: { dati: PerTipo[] }) {
  const max = Math.max(1, ...dati.map((d) => d.sessioni));
  return (
    <ul className="barre-tipo">
      {dati.map((d, i) => (
        <li key={d.tipo}>
          <span>{NOMI_TIPO[d.tipo]}</span>
          <span className="barre-tipo__barra" aria-hidden="true">
            <span style={{ width: `${(d.sessioni / max) * 100}%`, animationDelay: `${i * 80}ms` }} />
          </span>
          <span className="numero testo-2" style={{ fontSize: 13 }}>
            {d.sessioni} · {d.minuti} min
          </span>
        </li>
      ))}
    </ul>
  );
}
