import { registerSW } from 'virtual:pwa-register';

/** true se l'app è aperta dalla schermata Home e non in una scheda di Safari. */
export function inModalitaApp(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  return nav.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
}

interface Callback {
  onProntaOffline: () => void;
  /** C'è una versione nuova già attiva: ricaricare quando non disturba. */
  onAggiornamento: () => void;
}

let avviata = false;

/**
 * Registra il service worker. La nuova versione si attiva da sola appena
 * scaricata (skipWaiting in vite.config.ts), ma la pagina non si ricarica qui:
 * lo decide l'app, così non succede mentre si sta compilando un allenamento.
 * Quando l'app torna in primo piano si controlla se c'è un aggiornamento.
 */
export function avviaPwa({ onProntaOffline, onAggiornamento }: Callback): void {
  if (avviata || !('serviceWorker' in navigator)) return;
  avviata = true;
  const aveva = !!navigator.serviceWorker.controller;
  if (aveva) onProntaOffline();
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // al primo avvio il controller arriva senza che ci sia una versione vecchia
    if (aveva) onAggiornamento();
  });
  registerSW({
    immediate: true,
    onOfflineReady: onProntaOffline,
    onRegisteredSW(_url, registrazione) {
      if (!registrazione) return;
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void registrazione.update();
      });
    },
  });
}
