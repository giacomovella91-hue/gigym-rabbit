// Feedback tattile su iPhone. iOS non supporta navigator.vibrate, ma da iOS 18
// un <input type="checkbox" switch> attivato con un click sulla sua label
// produce un leggero tocco. Dove non funziona non succede niente.
// Funziona solo dentro un gesto dell'utente (un tocco), non da un timer.
let etichetta: HTMLLabelElement | null = null;

export function tocco(): void {
  try {
    etichetta?.click();
  } catch {
    // niente
  }
}

export function Tattile() {
  return (
    <label
      ref={(el) => {
        etichetta = el;
      }}
      aria-hidden="true"
      style={{ position: 'fixed', width: 1, height: 1, overflow: 'hidden', opacity: 0, pointerEvents: 'none', left: -10, top: -10 }}
    >
      <input
        type="checkbox"
        tabIndex={-1}
        ref={(el) => {
          el?.setAttribute('switch', '');
        }}
      />
    </label>
  );
}
