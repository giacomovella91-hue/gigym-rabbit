import type { GiornoSettimana } from '../dati/sessioni';
import './componenti.css';

const LETTERE = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];
const NOMI = ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica'];

interface Props {
  giorni: GiornoSettimana[];
  oggi: string;
  fatte: number;
  obiettivo: number;
  /** Giorno appena registrato: la casella fa uno scatto. */
  appena?: string | null;
}

export function Settimana({ giorni, oggi, fatte, obiettivo, appena }: Props) {
  return (
    <section className="settimana" aria-label="Questa settimana">
      <div className="settimana__testa">
        <span className="etichetta">Questa settimana</span>
        <span
          className={`settimana__conteggio${fatte >= obiettivo ? ' settimana__conteggio--fatto' : ''}${appena ? ' anim-scatto' : ''}`}
          aria-label={`${fatte} allenamenti su ${obiettivo}`}
        >
          {fatte} / {obiettivo}
        </span>
      </div>
      <ol className="settimana__giorni">
        {giorni.map((g, i) => {
          const classi = ['settimana__casella'];
          if (g.sessioni > 0) classi.push('settimana__casella--fatto');
          if (g.data === oggi) classi.push('settimana__casella--oggi');
          if (g.data > oggi) classi.push('settimana__casella--futuro');
          if (g.data === appena) classi.push('settimana__casella--appena');
          const descrizione =
            g.sessioni === 0 ? 'nessun allenamento' : g.sessioni === 1 ? '1 allenamento' : `${g.sessioni} allenamenti`;
          return (
            <li key={g.data} className="settimana__giorno" aria-label={`${NOMI[i]}: ${descrizione}`}>
              <span className="settimana__lettera" aria-hidden="true">
                {LETTERE[i]}
              </span>
              <span className={classi.join(' ')} aria-hidden="true">
                {g.sessioni > 1 ? g.sessioni : ''}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
