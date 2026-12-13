// Esegui con: node riferimento/verifica.mjs
// Controlla che il modello di riferimento dia i risultati attesi in casi-test.json.
// L'implementazione nell'app deve passare gli stessi casi (vedi CLAUDE.md, fase 2).
import { readFileSync } from 'fs';
import { calcolaForma, effettoSessione } from './forma.mjs';

const { casi, effetto } = JSON.parse(readFileSync(new URL('./casi-test.json', import.meta.url)));
let errori = 0;
const vicino = (a, b) => Math.abs(a - b) < 0.01;

for (const c of casi) {
  const r = calcolaForma(c.input);
  const cambi = []; let prev = null;
  for (const h of r.storico) { if (prev !== null && h.livello !== prev) cambi.push([h.data, h.livello]); prev = h.livello; }
  const ok = vicino(r.forma, c.atteso.forma) && r.livello === c.atteso.livello && r.livelloMax === c.atteso.livelloMax
    && r.prossimaSoglia === c.atteso.prossimaSoglia && JSON.stringify(cambi) === JSON.stringify(c.atteso.cambiDiLivello);
  console.log(ok ? 'ok  ' : 'NO  ', c.nome);
  if (!ok) errori++;
}
const e = effettoSessione(effetto.input, effetto.nuovaSessione);
const okE = Object.entries(effetto.atteso).every(([k, v]) => typeof v === 'number' ? vicino(e[k], v) : e[k] === v);
console.log(okE ? 'ok  ' : 'NO  ', effetto.nome);
if (!okE) errori++;
process.exit(errori ? 1 : 0);
