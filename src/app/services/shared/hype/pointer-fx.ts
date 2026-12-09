import { prefersReducedMotion } from '../motion';

/**
 * Branch sperimentale di animazioni: effetti che seguono il mouse.
 * - card olografiche: ogni .anime-card si inclina leggermente verso il
 *   puntatore e riceve un riflesso tenue (variabili --mx/--my, stile in hype.css);
 * - pulsanti magnetici: .btn sotto il puntatore lo segue di poco.
 * Un solo listener sul documento, fuori da Angular. Solo con mouse
 * (hover + pointer fine) e senza reduced-motion.
 */

const TILT = 6; // gradi massimi
const MAGNET = 0.15; // quanto il pulsante segue il puntatore

let started = false;

export function startPointerFx(): void {
  if (started || typeof window === 'undefined' || typeof matchMedia !== 'function') return;
  if (prefersReducedMotion()) return;
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  started = true;

  let tilted: HTMLElement | null = null;
  let magnet: HTMLElement | null = null;

  const resetTilt = () => {
    if (!tilted) return;
    tilted.style.transform = '';
    tilted.classList.remove('hype-tilt');
    tilted = null;
  };

  const tilt = (card: HTMLElement, e: PointerEvent) => {
    if (tilted !== card) {
      resetTilt();
      tilted = card;
      card.classList.add('hype-tilt');
    }
    const r = card.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width; // 0..1
    const py = (e.clientY - r.top) / r.height;
    const ry = (px - 0.5) * 2 * TILT;
    const rx = (0.5 - py) * 2 * TILT;
    card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-3px)`;
    card.style.setProperty('--mx', `${px * 100}%`);
    card.style.setProperty('--my', `${py * 100}%`);
  };

  const resetMagnet = () => {
    if (!magnet) return;
    magnet.style.translate = '';
    magnet = null;
  };

  const attract = (btn: HTMLElement, e: PointerEvent) => {
    if (magnet !== btn) {
      resetMagnet();
      magnet = btn;
    }
    const r = btn.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) * MAGNET;
    const dy = (e.clientY - (r.top + r.height / 2)) * MAGNET;
    btn.style.translate = `${dx}px ${dy}px`;
  };

  document.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      const target = e.target instanceof Element ? e.target : null;

      const card = target?.closest<HTMLElement>('.anime-card:not(.list-card)');
      if (card) tilt(card, e);
      else resetTilt();

      const btn = target?.closest<HTMLElement>('.btn:not(:disabled), .slider-arrow:not(:disabled)');
      if (btn) attract(btn, e);
      else resetMagnet();
    },
    { passive: true },
  );

  // Al clic la card torna dritta, così il poster parte pulito verso la scheda
  document.addEventListener('pointerdown', resetTilt, { passive: true });

  document.addEventListener('pointerleave', () => {
    resetTilt();
    resetMagnet();
  });
}
