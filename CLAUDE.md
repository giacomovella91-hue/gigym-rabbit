# GIGYM RABBIT

Web app per iPhone, installata dalla schermata Home, con cui una persona registra i propri allenamenti (pesi, corsa, yoga/pilates, corsi in palestra). Al centro c'è un coniglio in pixel art: ha 20 stati e cambia in base a quanto lei si allena rispetto all'obiettivo settimanale. Il coniglio è l'incentivo: deve venirle voglia di allenarsi per vederlo cambiare.

Un'unica utente, nessun account e nessun server: i dati restano sul telefono e si salvano con un export.

## Regole di lavoro

- Lavora per fasi (in fondo al file). A inizio fase proponi un piano breve. Alla fine fai girare i test, fai un commit e dimmi cosa provare sull'iPhone.
- Prima di aggiungere una dipendenza che non è nella lista dello stack, chiedi.
- Non cambiare i parametri del modello di forma (`riferimento/forma.mjs`, `PARAMETRI`) senza chiedere: sono stati tarati con simulazioni.
- Interfaccia in italiano. Tono semplice, niente entusiasmo finto.
- Niente analytics, tracciamento o chiamate di rete. I font si includono nel progetto, non vanno presi da Google Fonts.
- La UX deve restare minimale: poche schermate, pochi tocchi per registrare un allenamento, dati mostrati in modo semplice. Poco testo: niente paragrafi di spiegazione, etichette brevi.

## Stack

- Vite + React + TypeScript
- `vite-plugin-pwa`: manifest e service worker, l'app funziona offline
- `idb-keyval`: salvataggio in IndexedDB
- `@fontsource/space-grotesk` e `@fontsource/jetbrains-mono`
- Vitest per i test
- Pubblicazione su GitHub Pages con una GitHub Action. In `vite.config` imposta `base: '/gigym-rabbit/'`, o il nome che avrà il repository.

Dettagli per iPhone:
- `display: standalone`, `theme_color` e `background_color` `#0a0a0b`, `apple-touch-icon` 180×180 (il coniglio dello stato 13 su fondo nero)
- `<meta name="apple-mobile-web-app-capable" content="yes">` e `apple-mobile-web-app-status-bar-style` `black-translucent`
- `viewport-fit=cover`, rispetta `env(safe-area-inset-*)`
- All'avvio chiama `navigator.storage.persist()`
- Su iOS l'app installata ha uno spazio dati separato da Safari. Se la pagina è aperta in Safari e non come app (`navigator.standalone !== true` e niente `display-mode: standalone`), mostra solo una schermata che spiega come installarla: Condividi, poi "Aggiungi alla schermata Home". Non far registrare dati in Safari, perché poi non li troverebbe nell'app.

## Il modello di forma

L'implementazione di riferimento è `riferimento/forma.mjs`, con i casi di test in `riferimento/casi-test.json` (si verificano con `node riferimento/verifica.mjs`). Va portata in `src/modello/forma.ts` senza cambiare la logica, e il test Vitest deve passare tutti i casi di quel file.

In breve:
- La forma va da 0 a 100. Si parte da `formaIniziale = 30`, cioè dallo stato 7.
- Ogni giorno la forma si moltiplica per `exp(-1/21)`.
- Ogni giorno con almeno un allenamento aggiunge `70 × (1 − exp(−7/21)) / obiettivo` punti, circa 6,6 con obiettivo 3. Si possono registrare più attività nello stesso giorno, ma il coniglio conta il giorno una volta sola (`maxSessioniGiorno: 1`). Anche la settimana nella Home conta i giorni, per corsa e per palestra.
- 20 stati da 5 punti. Il livello sale quando `forma >= livello×5 + 1` e scende solo quando `forma < (livello−1)×5 − 6`. Le soglie asimmetriche servono a non farlo andare avanti e indietro tra due sessioni.
- L'obiettivo settimanale è diviso in corsa e palestra (pesi, cardio, yoga, corsi) e ha una storia (`obiettivi: [{da, corsa, palestra}]`): se lei lo cambia, vale da quel giorno in poi. Il modello usa il totale `corsa + palestra` come `obiettivo`.
- Si può registrare qualsiasi giorno passato: una sessione prima di `dataInizio` sposta `dataInizio` a quel giorno.
- Lo stato non si salva: si ricalcola ogni volta dalle sessioni, da `dataInizio` a oggi. Va ricalcolato all'apertura e quando l'app torna in primo piano (`visibilitychange`), perché la forma cala anche nei giorni senza aperture.

Comportamento atteso con obiettivo 3: chi fa 3 sessioni a settimana arriva allo stato 13 in circa 8 settimane e lì si ferma, con 4 arriva al 17, con 5 al 20. Fermandosi del tutto perde uno stato ogni 3-5 giorni.

## Dati

```ts
type Tipo = 'pesi' | 'corsa' | 'cardio' | 'yoga' | 'corsi';
interface Esercizio { nome: string; serie: number; ripetizioni: number; kg?: number }  // kg facoltativi
interface Sessione {
  id: string; data: string;            // 'YYYY-MM-DD', giorno locale dell'utente
  tipo: Tipo; durataMin: number; fatica: number;   // fatica 1..10
  distanzaKm?: number;                 // solo corsa, facoltativa
  esercizi?: Esercizio[];              // solo pesi
  note?: string; creataIl: string;     // ISO timestamp
}
interface Dati {
  versione: 2;                         // la 1 aveva obiettivi { da, valore }: si converte all'import
  dataInizio: string; formaIniziale: number;
  obiettivi: { da: string; corsa: number; palestra: number }[];
  sessioni: Sessione[];
  catalogoEsercizi: string[];          // nomi creati da lei, per ricompilare
  scoperte: { livello: number; data: string }[];  // album: una volta scoperto, resta
}
```

- Un solo documento `Dati` in IndexedDB, salvato a ogni modifica.
- `scoperte` è l'unica cosa del coniglio che si salva: quando un livello viene raggiunto per la prima volta si aggiunge e non si toglie più, neanche se lei cancella delle sessioni.
- Export: file `gigym-rabbit-AAAA-MM-GG.json`. Su iPhone condividilo con `navigator.share({ files })`, così lei può salvarlo su File o iCloud Drive; se non è disponibile, scaricalo.
- Import: valida lo schema, mostra il riepilogo (numero di sessioni, date) e chiedi conferma prima di sostituire tutto.

## Il coniglio

- Gli sprite sono in `assets/coniglio/`: `stato-NN-*.svg` (64×64) e `sagoma-NN.svg` (lo stesso disegno, tutto scuro). `stati.json` ha nome, descrizione e intervallo di forma di ogni stato. `assets/tavola-stati.png` li mostra tutti.
- Mostrali sempre a multipli interi di 64 px (192, 256) con `image-rendering: pixelated`, così i pixel restano netti.
- Animazioni, in CSS con `steps()` per restare in stile pixel:
  - **Attesa:** il coniglio sale e scende di 2 px ogni 600 ms.
  - **Dopo il salvataggio:** salta, con una pioggia di quadratini oro e argento.
  - **Nuovo stato:** la sagoma lampeggia, un flash bianco, poi compare il nuovo coniglio.
- Con `prefers-reduced-motion` niente movimento, solo dissolvenze.
- Feedback tattile: iOS non supporta `navigator.vibrate`. Da iOS 18, se si attiva via codice un `<input type="checkbox" switch>` nascosto (con un click sulla sua `label`), Safari produce un leggero tocco. Usalo al salvataggio e allo sblocco di uno stato, ma prima verifica sul dispositivo che funzioni. Dove non funziona non succede niente, e va bene così.

## Schermate

Navigazione: una barra fissa in basso, sempre visibile, con Home, Storico, Statistiche, Album e Impostazioni. La Home è il centro. La registrazione si apre in un pannello sopra la schermata.

1. **Home**
   - In alto: il marchio GIGYM RABBIT e la data.
   - Il pannello del coniglio, con griglia sottile e angoli oro, che mostra "LIV 13 / 20" e "FORMA 64". Toccando la pancia si aprono le Statistiche: l'area del tocco è il centro del pannello, almeno 120×120.
   - Nome e descrizione dello stato.
   - Barra a 20 segmenti con la scritta "Prossimo stato a 66".
   - La settimana corrente da lunedì a domenica in due righe, Corsa e Palestra, con i giorni allenati in oro e il conteggio di ciascuna ("1/1", "2/3").
   - In basso il pulsante oro "Registra allenamento".
2. **Registra**, un pannello che sale dal basso con un passo alla volta; scegliere un'opzione porta al passo dopo, alla fine un riepilogo dove ogni riga riapre il suo passo. Le modifiche partono dal riepilogo, con "Elimina allenamento".
   - Tipo (5 pulsanti: Pesi, Corsa, Cardio, Yoga/Pilates, Corsi). Cardio conta come palestra.
   - Data: oggi per default, modificabile per registrare il giorno prima.
   - Durata a passi di 5 minuti.
   - Fatica da 1 a 10.
   - Per i pesi: lista di esercizi. Lei li aggiunge e li sceglie dal suo catalogo, e serie, ripetizioni e kg (facoltativi) sono già compilati con i valori dell'ultima volta.
   - Per la corsa: km, facoltativi.
   - Pulsante "Salva e nutri il coniglio".
3. **Dopo il salvataggio**, nella Home (nessuna schermata a parte)
   - Usa `effettoSessione`.
   - Il pannello si chiude e il coniglio festeggia nella Home: salto, forma che sale da prima a dopo, barra che si riempie.
   - Se è stato sbloccato un nuovo stato, l'animazione di scoperta e "Nuovo stato · 13/20" accanto al nome.
   - Un riquadro con i punti ("+6,6"), tipo e giorno, e i pulsanti Modifica e Annulla (Annulla elimina subito l'allenamento appena salvato). Se batte un record (passo, distanza, kg di un esercizio), una riga in più; la prima volta non è un record.
   - **Storico:** tutti gli allenamenti per settimana, con i giorni allenati di ciascuna; toccandone uno si modifica o si elimina (con conferma).
4. **Statistiche**, dall'alto
   - Questa settimana contro la scorsa: km, passo medio, tempo di corsa, volte e tempo in palestra; in oro dove va meglio. Le volte sono giorni (più attività nello stesso giorno sono un ingresso in palestra), i minuti si sommano.
   - Corsa: km a settimana nelle ultime 8, con il passo medio sotto ogni colonna; record di passo e di distanza.
   - Esercizi: ultima volta (serie × ripetizioni · kg), quante volte, kg guadagnati dalla prima, record; toccandone uno si apre la sua storia.
   - Allenamenti contro obiettivo nelle ultime 8 settimane, corsa e palestra affiancate.
   - Curva di forma delle ultime 12 settimane, presa dallo storico.
5. **Album:** 20 caselle. Gli stati scoperti mostrano sprite, nome e data della scoperta; gli altri solo la sagoma e "???".
6. **Impostazioni**
   - Obiettivo settimanale: corsa e palestra, da 0 a 7 ciascuno, totale almeno 1. Si salva "Da oggi" o "Per un periodo" (fino a una data, es. per un infortunio), dopo il quale torna da solo l'obiettivo abituale; "Torna subito" lo chiude prima.
   - Esporta e importa i dati.
   - Una riga che ricorda di fare l'export prima di cambiare telefono.
   - Avanzate (chiusa): "Ricomincia da zero", con conferma. Cancella allenamenti, esercizi salvati e album, il coniglio riparte oggi dallo stato 7; resta l'obiettivo.
7. **Primo avvio** (solo nell'app installata): una schermata con il coniglio dello stato 7 e la scelta dell'obiettivo, corsa 1 e palestra 2 per default. `dataInizio` è oggi.

## Stile

- Nero, argento e oro. Professionale, con un'aria da strumento scientifico, ma niente di tamarro.
- Il coniglio è l'unico elemento colorato.

| Token | Valore |
|---|---|
| sfondo | `#0a0a0b` |
| superficie | `#0f0f12` |
| bordo | `#232328` |
| testo | `#eceef2` |
| testo secondario | `#a3a8b2` |
| testo terziario | `#8b909a` |
| oro | `#e2b84a` |
| oro chiaro | `#fbe7a1` |
| argento | `#c9ced6` |

- Titoli e testo in Space Grotesk. Numeri ed etichette in JetBrains Mono: le etichette maiuscole, a 11 px, con spaziatura 0.12em.
- Raggi da 16 px per le card e 20 px per il pannello del coniglio. Il pulsante principale è oro, alto 56 px, con testo nero.
- Tocchi da almeno 44 px, contrasto del testo almeno 4.5:1, niente emoji, icone SVG a tratto.

## Fasi

1. **Base e pubblicazione.**
   - Scaffold, PWA, font, colori e GitHub Action su Pages.
   - Fatto quando: l'app si installa sull'iPhone dalla schermata Home, si apre senza la barra di Safari e funziona offline.
2. **Modello.**
   - `src/modello/forma.ts` più il test su `riferimento/casi-test.json`.
   - Fatto quando: passano tutti i casi.
3. **Dati.**
   - Salvataggio, schema, export e import, `persist()`, schermata di installazione per chi è in Safari.
   - Fatto quando: un export importato su un'installazione pulita dà la stessa forma e lo stesso album.
4. **Home, Registra, Dopo il salvataggio.**
   - Fatto quando: registrando un allenamento si vede il cambio di forma e, se serve, lo sblocco.
5. **Statistiche, Album, Impostazioni, primo avvio.**
6. **Rifinitura.**
   - Animazioni, feedback tattile, accessibilità, prova completa sull'iPhone.
