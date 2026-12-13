# Come partire

Questa cartella è il punto di partenza per costruire GIGYM RABBIT con Claude Code. Contiene:

- `CLAUDE.md`: le istruzioni di progetto. Claude Code le legge da solo a ogni sessione.
- `riferimento/`: il modello di forma già scritto e verificato, con i casi di test (`node riferimento/verifica.mjs`).
- `assets/coniglio/`: i 20 stati del coniglio, le 20 sagome e `stati.json`.
- `assets/tavola-stati.png`: tutti gli stati in un'unica immagine.
- `assets/sorgente-coniglio/`: gli script Python che disegnano il coniglio, se vuoi ritoccarlo.
- `PRIMO_PROMPT.md`: il messaggio da incollare per iniziare.

## Passi

1. Scompatta la cartella dove tieni i progetti, per esempio `~/Progetti/gigym-rabbit`.
2. Su GitHub crea un repository vuoto chiamato `gigym-rabbit`. Con un account gratuito GitHub Pages funziona solo con i repository pubblici. Non è un problema: i dati di allenamento non finiscono mai nel repository, restano sul suo telefono.
3. Nel terminale:
   ```
   cd ~/Progetti/gigym-rabbit
   git init
   git remote add origin git@github.com:TUO-UTENTE/gigym-rabbit.git
   claude
   ```
4. Incolla il contenuto di `PRIMO_PROMPT.md`.
5. A fine fase 1, su GitHub apri Settings › Pages e alla voce Source scegli "GitHub Actions". L'indirizzo sarà `https://TUO-UTENTE.github.io/gigym-rabbit/`.
6. Sul suo iPhone apri quell'indirizzo in Safari, tocca Condividi e poi "Aggiungi alla schermata Home". Da lì in avanti va aperta sempre dall'icona. Su iPhone l'app installata e Safari tengono i dati separati.

## Cose da sapere

- Gli aggiornamenti arrivano da soli: a ogni push l'app si aggiorna alla riapertura successiva, e i dati restano.
- I dati si perdono se lei cancella l'icona dalla schermata Home o cambia telefono. Per questo c'è l'export nelle Impostazioni: conviene farlo ogni tanto e salvarlo su iCloud Drive.
- Il riferimento visivo delle schermate è il canvas di design che abbiamo fatto in chat. Claude Code non può aprirlo, per questo `CLAUDE.md` descrive tutto a parole.
