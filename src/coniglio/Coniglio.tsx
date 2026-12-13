import type { ReactNode } from 'react';
import { formaIntera } from '../util/testi';
import { stato } from './stati';
import './coniglio.css';

interface Props {
  livello: number;
  /** Multiplo intero di 64, così i pixel restano netti. */
  lato?: 64 | 128 | 192 | 256;
  sagoma?: boolean;
  animazione?: 'attesa' | 'nessuna';
  /** Classe in più, es. un'animazione una tantum (anim-salto). */
  className?: string;
}

export function Coniglio({ livello, lato = 192, sagoma = false, animazione = 'attesa', className }: Props) {
  const s = stato(livello);
  const classi = ['coniglio'];
  if (sagoma) classi.push('coniglio--sagoma');
  if (animazione === 'attesa' && !className) classi.push('coniglio--attesa');
  if (className) classi.push(className);
  return (
    <img
      className={classi.join(' ')}
      src={sagoma ? s.sagoma : s.sprite}
      width={lato}
      height={lato}
      alt={sagoma ? 'Stato ancora da scoprire' : `Coniglio: ${s.nome}`}
      draggable={false}
    />
  );
}

interface PropsPannello {
  livello: number;
  forma: number;
  /** Al posto del coniglio normale (es. sagoma o coniglio che salta). */
  coniglio?: ReactNode;
  /** Sovrapposizioni: pioggia, flash. */
  children?: ReactNode;
  /** Classe in più sul numero della forma (es. anim-scatto). */
  classeForma?: string;
  /** Tocco sulla pancia: apre le statistiche. */
  onPancia?: () => void;
  /** Mostra la scritta che spiega il tocco sulla pancia. */
  suggerimento?: boolean;
}

export function PannelloConiglio({ livello, forma, coniglio, children, classeForma, onPancia, suggerimento }: PropsPannello) {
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
          FORMA <span className={`numero${classeForma ? ` ${classeForma}` : ''}`} style={{ display: 'inline-block' }}>{formaIntera(forma)}</span>
        </span>
      </div>
      {coniglio ?? <Coniglio livello={livello} />}
      {onPancia && (
        <button type="button" className="pannello-coniglio__pancia" onClick={onPancia} aria-label="Apri le statistiche" />
      )}
      {suggerimento && <span className="etichetta pannello-coniglio__suggerimento anim-comparsa">Tocca il coniglio per le statistiche</span>}
      {children}
    </section>
  );
}
