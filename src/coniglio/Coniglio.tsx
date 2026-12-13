import { formaIntera } from '../util/testi';
import { stato } from './stati';
import './coniglio.css';

interface Props {
  livello: number;
  /** Multiplo intero di 64, così i pixel restano netti. */
  lato?: 128 | 192 | 256;
  sagoma?: boolean;
  animazione?: 'attesa' | 'nessuna';
}

export function Coniglio({ livello, lato = 192, sagoma = false, animazione = 'attesa' }: Props) {
  const s = stato(livello);
  return (
    <img
      className={`coniglio${animazione === 'attesa' ? ' coniglio--attesa' : ''}`}
      src={sagoma ? s.sagoma : s.sprite}
      width={lato}
      height={lato}
      alt={sagoma ? 'Stato ancora da scoprire' : `Coniglio: ${s.nome}`}
      draggable={false}
    />
  );
}

export function PannelloConiglio({ livello, forma }: { livello: number; forma: number }) {
  return (
    <section className="pannello-coniglio" aria-label="Il tuo coniglio">
      <span className="angolo angolo--as" />
      <span className="angolo angolo--ad" />
      <span className="angolo angolo--bs" />
      <span className="angolo angolo--bd" />
      <div className="pannello-coniglio__testa">
        <span className="etichetta">
          LIV <span className="numero">{livello}</span> / 20
        </span>
        <span className="etichetta">
          FORMA <span className="numero">{formaIntera(forma)}</span>
        </span>
      </div>
      <Coniglio livello={livello} />
    </section>
  );
}
