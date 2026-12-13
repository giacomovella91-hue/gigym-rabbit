// Genera le icone PNG dell'app dal coniglio dello stato 13, su fondo nero.
// Nessuna dipendenza: gli sprite sono solo <rect> pieni, quindi si disegnano
// a mano su un buffer e si scrivono come PNG con zlib.
// Esegui con: npm run icone
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';

const radice = new URL('..', import.meta.url);
const sprite = readFileSync(new URL('assets/coniglio/stato-13-albero.svg', radice), 'utf8');
const SFONDO = [0x0a, 0x0a, 0x0b];

const rects = [...sprite.matchAll(/<rect x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)" fill="#([0-9a-f]{6})"\/>/gi)]
  .map((m) => ({ x: +m[1], y: +m[2], w: +m[3], h: +m[4], c: [0, 2, 4].map((i) => parseInt(m[5].slice(i, i + 2), 16)) }));
if (rects.length === 0) throw new Error('Nessun <rect> trovato nello sprite');

// lato: dimensione dell'icona; scala: multiplo intero di 64 px per il coniglio.
function disegna(lato, scala) {
  const px = new Uint8Array(lato * lato * 3);
  for (let i = 0; i < lato * lato; i++) px.set(SFONDO, i * 3);
  const off = Math.floor((lato - 64 * scala) / 2);
  for (const r of rects) {
    for (let y = r.y * scala; y < (r.y + r.h) * scala; y++) {
      for (let x = r.x * scala; x < (r.x + r.w) * scala; x++) {
        px.set(r.c, ((y + off) * lato + (x + off)) * 3);
      }
    }
  }
  return png(lato, px);
}

function blocco(tipo, dati) {
  const t = Buffer.from(tipo, 'ascii');
  const len = Buffer.alloc(4); len.writeUInt32BE(dati.length);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, dati])));
  return Buffer.concat([len, t, dati, crc]);
}

function png(lato, px) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(lato, 0); ihdr.writeUInt32BE(lato, 4);
  ihdr[8] = 8; ihdr[9] = 2; // 8 bit, RGB
  const righe = Buffer.alloc(lato * (lato * 3 + 1));
  for (let y = 0; y < lato; y++) {
    righe[y * (lato * 3 + 1)] = 0; // nessun filtro
    righe.set(px.subarray(y * lato * 3, (y + 1) * lato * 3), y * (lato * 3 + 1) + 1);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    blocco('IHDR', ihdr), blocco('IDAT', deflateSync(righe, { level: 9 })), blocco('IEND', Buffer.alloc(0)),
  ]);
}

const uscite = [
  ['apple-touch-icon.png', 180, 2], // 128 px di coniglio, centrato
  ['icon-192.png', 192, 2],
  ['icon-512.png', 512, 6],          // 384 px
  ['icon-maskable-512.png', 512, 5], // 320 px, dentro la zona sicura
];
mkdirSync(new URL('public/', radice), { recursive: true });
for (const [nome, lato, scala] of uscite) {
  writeFileSync(new URL(`public/${nome}`, radice), disegna(lato, scala));
  console.log(`public/${nome}  ${lato}×${lato}, coniglio ${64 * scala} px`);
}
writeFileSync(new URL('public/favicon.svg', radice), sprite);
console.log('public/favicon.svg');
