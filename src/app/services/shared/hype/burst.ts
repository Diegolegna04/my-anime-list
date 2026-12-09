import { prefersReducedMotion } from '../motion';

/**
 * Branch sperimentale di animazioni: piccoli scoppi di particelle DOM.
 * Ogni particella è un elemento fisso nel livello .hype-layer, animato con la
 * Web Animations API e rimosso a fine corsa.
 */
export type BurstKind = 'hearts' | 'confetti' | 'sparks' | 'petals';

export interface BurstOptions {
  kind?: BurstKind;
  count?: number;
  /** Distanza massima in px */
  spread?: number;
  /** Durata media in ms */
  duration?: number;
  /** Ritardo prima della partenza in ms */
  delay?: number;
  /** Direzione principale in gradi (0 = destra, -90 = su); senza, tutto intorno */
  angle?: number;
  /** Ampiezza del ventaglio in gradi, se c'è angle */
  arc?: number;
}

const COLORS = ['#7c4dff', '#ff4d9d', '#ffc107', '#22d3ee', '#4ade80', '#ff7a45', '#ffffff'];

let layer: HTMLElement | null = null;

/** Livello fisso sopra tutto, creato una volta sola */
export function hypeLayer(): HTMLElement {
  if (layer && layer.isConnected) return layer;
  layer = document.createElement('div');
  layer.className = 'hype-layer';
  layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);
  return layer;
}

export function originOf(target: Element | { x: number; y: number }): { x: number; y: number } {
  if ('getBoundingClientRect' in target) {
    const r = target.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  return target;
}

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];

function makeParticle(kind: BurstKind): HTMLElement {
  const el = document.createElement('span');
  el.className = `hype-particle hype-${kind}`;
  const color = pick(COLORS);
  switch (kind) {
    case 'hearts': {
      el.innerHTML = '<i class="fas fa-heart"></i>';
      el.style.color = pick(['#ff4d9d', '#ff2e63', '#ff7aa8', '#7c4dff']);
      el.style.fontSize = `${rand(9, 15)}px`;
      break;
    }
    case 'confetti': {
      el.style.background = color;
      el.style.width = `${rand(6, 12)}px`;
      el.style.height = `${rand(10, 18)}px`;
      break;
    }
    case 'sparks': {
      const size = rand(4, 9);
      el.style.width = el.style.height = `${size}px`;
      el.style.background = color;
      el.style.boxShadow = `0 0 ${size * 2}px ${size / 2}px ${color}`;
      break;
    }
    case 'petals': {
      el.style.width = `${rand(10, 16)}px`;
      el.style.height = `${rand(8, 12)}px`;
      el.style.background = pick(['#ffc0d9', '#ffb3c7', '#ffd6e5', '#f9a8d4']);
      break;
    }
  }
  return el;
}

/** Esplosione di particelle da un elemento o da un punto dello schermo */
export function burst(
  target: Element | { x: number; y: number } | null | undefined,
  options: BurstOptions = {},
): void {
  if (
    !target ||
    typeof document === 'undefined' ||
    typeof Element.prototype.animate !== 'function' ||
    prefersReducedMotion()
  ) {
    return;
  }
  const {
    kind = 'confetti',
    count = 10,
    spread = 50,
    duration = 750,
    delay = 0,
    angle,
    arc = 120,
  } = options;
  const { x, y } = originOf(target);
  const host = hypeLayer();

  for (let i = 0; i < count; i++) {
    const p = makeParticle(kind);
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    host.appendChild(p);

    const deg = angle === undefined ? rand(0, 360) : angle + rand(-arc / 2, arc / 2);
    const rad = (deg * Math.PI) / 180;
    const dist = rand(spread * 0.35, spread);
    const dx = Math.cos(rad) * dist;
    const dy = Math.sin(rad) * dist;
    // Un filo di gravità: a fine corsa la particella è scesa di poco
    const fall = rand(0.1, 0.35) * spread;
    const spin = kind === 'hearts' ? rand(-40, 40) : rand(-360, 360);
    const scale = rand(0.6, 1);
    const time = duration * rand(0.7, 1.3);

    const anim = p.animate(
      [
        { transform: `translate(-50%, -50%) translate(0, 0) rotate(0deg) scale(0)`, opacity: 1 },
        {
          transform: `translate(-50%, -50%) translate(${dx * 0.75}px, ${dy * 0.75}px) rotate(${spin * 0.4}deg) scale(${scale})`,
          opacity: 1,
          offset: 0.3,
        },
        {
          transform: `translate(-50%, -50%) translate(${dx}px, ${dy + fall}px) rotate(${spin}deg) scale(${scale * 0.6})`,
          opacity: 0,
        },
      ],
      {
        duration: time,
        delay: delay + rand(0, 80),
        easing: 'cubic-bezier(0.12, 0.8, 0.3, 1)',
        fill: 'both',
      },
    );
    anim.finished.then(
      () => p.remove(),
      () => p.remove(),
    );
  }
}
