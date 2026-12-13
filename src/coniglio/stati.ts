import elenco from '../../assets/coniglio/stati.json';

export interface StatoConiglio {
  livello: number;
  chiave: string;
  nome: string;
  descrizione: string;
  formaDa: number;
  formaA: number;
  sprite: string; // URL dello sprite colorato
  sagoma: string; // URL della sagoma scura
}

const file = import.meta.glob<string>('../../assets/coniglio/*.svg', {
  eager: true,
  query: '?url',
  import: 'default',
});

function url(nome: string): string {
  const u = file[`../../assets/coniglio/${nome}`];
  if (!u) throw new Error(`Sprite mancante: ${nome}`);
  return u;
}

export const STATI: readonly StatoConiglio[] = elenco.map((s) => ({
  livello: s.livello,
  chiave: s.chiave,
  nome: s.nome,
  descrizione: s.descrizione,
  formaDa: s.formaDa,
  formaA: s.formaA,
  sprite: url(s.file),
  sagoma: url(s.sagoma),
}));

export function stato(livello: number): StatoConiglio {
  const s = STATI[livello - 1];
  if (!s) throw new Error(`Livello fuori intervallo: ${livello}`);
  return s;
}
