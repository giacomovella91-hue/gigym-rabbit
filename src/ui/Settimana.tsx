import type { Conteggio, GiornoSettimana } from '../dati/sessioni';
import type { Categoria, Obiettivo } from '../dati/tipi';
import './componenti.css';

const LETTERE = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];
const NOMI = ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica'];
const RIGHE: { categoria: Categoria; nome: string }[] = [
  { categoria: 'corsa', nome: 'Corsa' },
  { categoria: 'palestra', nome: 'Palestra' },
];

interface Props {
  giorni: GiornoSettimana[];
  oggi: string;
  fatte: Conteggio;
  obiettivo: Obiettivo;
  /** Giorno appena registrato: la casella fa uno scatto. */
  appena?: string | null;
}

/** La settimana in due righe, corsa e palestra, ognuna con il suo obiettivo. */
export function Settimana({ giorni, oggi, fatte, obiettivo, appena }: Props) {
  return (
    <section className="settimana" aria-label="Questa settimana">
      <div className="settimana__griglia">
        <span className="etichetta">Settimana</span>
        {LETTERE.map((l, i) => (
          <span key={i} className={`settimana__lettera${giorni[i].data === oggi ? ' settimana__lettera--oggi' : ''}`} aria-hidden="true">
            {l}
          </span>
        ))}
        <span />
        {RIGHE.map(({ categoria, nome }) => {
          const n = fatte[categoria];
          const obi = obiettivo[categoria];
          return (
            <div key={categoria} className="settimana__riga" role="group" aria-label={`${nome}: ${n} su ${obi}`}>
              <span className="settimana__nome">{nome}</span>
              {giorni.map((g, i) => {
                const k = g[categoria];
                const classi = ['settimana__casella'];
                if (k > 0) classi.push('settimana__casella--fatto');
                if (g.data === oggi) classi.push('settimana__casella--oggi');
                if (g.data > oggi) classi.push('settimana__casella--futuro');
                if (g.data === appena && k > 0) classi.push('settimana__casella--appena');
                return (
                  <span key={g.data} className={classi.join(' ')} aria-label={`${NOMI[i]}: ${k > 0 ? 'fatto' : 'no'}`}>
                    {k > 1 ? k : ''}
                  </span>
                );
              })}
              <span
                className={`settimana__conteggio${obi > 0 && n >= obi ? ' settimana__conteggio--fatto' : ''}${appena ? ' anim-scatto' : ''}`}
              >
                {n}/{obi}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
