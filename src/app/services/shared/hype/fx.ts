import { prefersReducedMotion } from '../motion';
import { hypeLayer } from './burst';

/**
 * Branch sperimentale di animazioni: effetti brevi legati a un'azione.
 * Tutti si spengono con prefers-reduced-motion.
 */

// Spento anche dove manca la Web Animations API (jsdom nei test)
const off = () =>
  typeof document === 'undefined' ||
  typeof Element.prototype.animate !== 'function' ||
  prefersReducedMotion();

/**
 * Giro 3D di una card: si gira di taglio, `swap` cambia il contenuto mentre
 * non si vede, poi la card torna di fronte con un piccolo rimbalzo.
 */
export function flipSwap(el: HTMLElement | null | undefined, swap: () => void): void {
  if (!el || off()) {
    swap();
    return;
  }
  const out = el.animate(
    [
      { transform: 'perspective(1200px) rotateY(0deg)' },
      { transform: 'perspective(1200px) rotateY(90deg)' },
    ],
    { duration: 200, easing: 'cubic-bezier(0.55, 0, 1, 0.45)', fill: 'forwards' },
  );
  out.finished.then(
    () => {
      swap();
      el.animate(
        [
          { transform: 'perspective(1200px) rotateY(-90deg)' },
          { transform: 'perspective(1200px) rotateY(6deg)', offset: 0.7 },
          { transform: 'perspective(1200px) rotateY(0deg)' },
        ],
        { duration: 420, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
      );
      out.cancel();
    },
    () => swap(),
  );
}

/** Anello che si allarga attorno a un elemento e svanisce (conferma di un'azione) */
export function ringPulse(el: Element | null | undefined, color = 'var(--accent-color)'): void {
  if (!el || off()) return;
  const r = el.getBoundingClientRect();
  const ring = document.createElement('span');
  ring.className = 'hype-ring';
  ring.style.left = `${r.left}px`;
  ring.style.top = `${r.top}px`;
  ring.style.width = `${r.width}px`;
  ring.style.height = `${r.height}px`;
  ring.style.borderColor = color;
  ring.style.borderRadius = getComputedStyle(el).borderRadius;
  hypeLayer().appendChild(ring);
  ring
    .animate(
      [
        { transform: 'scale(1)', opacity: 0.8 },
        { transform: 'scale(1.25, 1.6)', opacity: 0 },
      ],
      { duration: 550, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'both' },
    )
    .finished.then(
      () => ring.remove(),
      () => ring.remove(),
    );
}
