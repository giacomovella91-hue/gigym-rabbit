import type { CorsaSettimana } from '../dati/progressi';
import { passoTesto, type Settimana } from '../dati/statistiche';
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

/** Per ogni settimana due colonne, corsa e palestra, con il segno del loro obiettivo. */
export function GraficoSettimane({ settimane }: { settimane: Settimana[] }) {
  const max = Math.max(3, ...settimane.flatMap((s) => [s.fatte.corsa, s.fatte.palestra, s.obiettivo.corsa, s.obiettivo.palestra]));
  const largo = L / settimane.length;
  const alto = H - M.su - M.giu - 12;
  const y = (v: number) => M.su + 12 + (1 - v / max) * alto;
  const w = Math.min(14, (largo - 10) / 2);
  return (
    <svg className="grafico" viewBox={`0 0 ${L} ${H}`} role="img" aria-label="Corsa e palestra per settimana, con gli obiettivi">
      <line className="grafico__griglia" x1={0} x2={L} y1={y(0)} y2={y(0)} />
      {settimane.map((s, i) => {
        const cx = i * largo + largo / 2;
        const colonne = [
          { k: 'corsa' as const, x: cx - w - 1 },
          { k: 'palestra' as const, x: cx + 1 },
        ];
        return (
          <g key={s.lunedi}>
            {colonne.map(({ k, x }) => (
              <g key={k}>
                {s.fatte[k] > 0 && (
                  <rect
                    className={`grafico__colonna grafico__colonna--${k}`}
                    x={x}
                    y={y(s.fatte[k])}
                    width={w}
                    height={y(0) - y(s.fatte[k])}
                    style={{ animationDelay: `${i * 70}ms` }}
                  />
                )}
                {s.obiettivo[k] > 0 && (
                  <line className="grafico__obiettivo" x1={x - 1} x2={x + w + 1} y1={y(s.obiettivo[k])} y2={y(s.obiettivo[k])} />
                )}
              </g>
            ))}
            <text x={cx} y={H - 4} textAnchor="middle">
              {i === settimane.length - 1 ? 'ora' : dataCorta(s.lunedi).replace(' ', '\u00a0')}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Km di corsa per settimana, con il passo medio sotto ogni colonna. */
export function GraficoKm({ settimane }: { settimane: CorsaSettimana[] }) {
  const HK = 170;
  const max = Math.max(5, ...settimane.map((s) => s.km));
  const largo = L / settimane.length;
  const base = HK - 30;
  const alto = base - 16;
  const y = (v: number) => base - (v / max) * alto;
  const w = Math.min(22, largo - 10);
  return (
    <svg className="grafico" viewBox={`0 0 ${L} ${HK}`} role="img" aria-label="Km di corsa e passo medio per settimana">
      <line className="grafico__griglia" x1={0} x2={L} y1={base} y2={base} />
      {settimane.map((s, i) => {
        const cx = i * largo + largo / 2;
        return (
          <g key={s.lunedi}>
            {s.km > 0 && (
              <>
                <rect
                  className="grafico__colonna"
                  x={cx - w / 2}
                  y={y(s.km)}
                  width={w}
                  height={base - y(s.km)}
                  style={{ animationDelay: `${i * 70}ms` }}
                />
                <text x={cx} y={y(s.km) - 4} textAnchor="middle" className="grafico__valore">
                  {formatoKm(s.km)}
                </text>
              </>
            )}
            <text x={cx} y={base + 13} textAnchor="middle" className="grafico__passo">
              {s.passo === null ? '–' : passoTesto(s.passo).replace(' /km', '')}
            </text>
            <text x={cx} y={HK - 2} textAnchor="middle">
              {i === settimane.length - 1 ? 'ora' : dataCorta(s.lunedi).replace(' ', ' ')}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

const formatoKm = (km: number) => new Intl.NumberFormat('it-IT', { maximumFractionDigits: 1 }).format(km);
