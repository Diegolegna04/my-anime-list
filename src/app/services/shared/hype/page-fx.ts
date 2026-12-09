import { prefersReducedMotion } from '../motion';

/**
 * Branch sperimentale di animazioni: transizioni a tutta pagina.
 */

/**
 * Cambio pagina con una tendina diagonale rapida: la pagina nuova scorre
 * sopra la vecchia. Gli stili sono in hype.css sotto html.hype-page-vt.
 */
export function hypePageTransition(transition: { finished: Promise<unknown> }): void {
  if (typeof document === 'undefined' || prefersReducedMotion()) return;
  const root = document.documentElement;
  root.classList.add('hype-page-vt');
  const cleanup = () => root.classList.remove('hype-page-vt');
  transition.finished.then(cleanup, cleanup);
}

/**
 * Cambio tema con un cerchio che si allarga dal pulsante premuto.
 * `apply` deve cambiare le classi del tema in modo sincrono.
 */
export function circleThemeSwap(apply: () => void): void {
  const doc = typeof document === 'undefined' ? null : document;
  if (!doc || typeof doc.startViewTransition !== 'function' || prefersReducedMotion()) {
    apply();
    return;
  }
  // Il pulsante appena premuto è quello che ha il focus; altrimenti l'angolo in alto a destra
  const active = doc.activeElement as HTMLElement | null;
  const rect = active && active !== doc.body ? active.getBoundingClientRect() : null;
  const x = rect ? rect.left + rect.width / 2 : innerWidth - 40;
  const y = rect ? rect.top + rect.height / 2 : 40;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

  const root = doc.documentElement;
  root.classList.add('hype-theme-vt');
  const transition = doc.startViewTransition(apply);
  transition.ready
    .then(() => {
      root.animate(
        {
          clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`],
        },
        {
          duration: 750,
          easing: 'cubic-bezier(0.7, 0, 0.2, 1)',
          pseudoElement: '::view-transition-new(root)',
        },
      );
    })
    .catch(() => undefined);
  const cleanup = () => root.classList.remove('hype-theme-vt');
  transition.finished.then(cleanup, cleanup);
}
