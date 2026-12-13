import { registerSW } from 'virtual:pwa-register';

/** true se l'app è aperta dalla schermata Home e non in una scheda di Safari. */
export function inModalitaApp(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  return nav.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
}

/**
 * Registra il service worker. Con registerType 'autoUpdate' la nuova versione
 * si installa da sola e la pagina si ricarica. Quando l'app torna in primo
 * piano si controlla se c'è un aggiornamento.
 */
let avviata = false;

export function avviaPwa(onProntaOffline: () => void): void {
  if (avviata || !('serviceWorker' in navigator)) return;
  avviata = true;
  if (navigator.serviceWorker.controller) onProntaOffline();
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
