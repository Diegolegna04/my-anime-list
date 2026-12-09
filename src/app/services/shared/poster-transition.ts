import { Directive, ElementRef, inject, input } from '@angular/core';

/*
 * Poster che "vola" dalla card alla copertina della scheda (View Transitions).
 *
 * Il nome `poster` (classe .vt-poster in styles.css) deve stare su un solo
 * elemento per volta, altrimenti il browser salta la transizione: lo riceve
 * solo l'immagine cliccata, e alla fine di ogni transizione viene tolto
 * (app.routes.ts). La scheda, mentre carica, mostra subito lo stesso poster
 * con lo stesso nome, così il volo ha un punto d'arrivo.
 *
 * Al ritorno (indietro o qualsiasi pagina lasciando la scheda) il volo si fa
 * al contrario: la copertina della scheda (data-poster-cover) torna nella
 * card dello stesso anime (data-poster-id), se la nuova pagina ne mostra una.
 *
 * Tornando indietro, inoltre, la pagina si rimette con la card cliccata dove
 * stava: il ripristino dello scroll del router arriva prima che la lista sia
 * caricata, quando la pagina è ancora corta, e da solo sbaglia posizione.
 */

const POSTER_CLASS = 'vt-poster';

let pending: { animeId: number; src: string } | null = null;
/** Anime del volo in avanti appena preparato, per l'atterraggio (landPosterFlight) */
let flightAnimeId: number | null = null;

export function clearPosterTransition(): void {
  document.querySelectorAll(`.${POSTER_CLASS}`).forEach((el) => el.classList.remove(POSTER_CLASS));
}

export function preparePosterTransition(
  animeId: number | null | undefined,
  img: HTMLImageElement | null,
): void {
  clearPosterTransition();
  removeGhost();
  pending = null;
  flightAnimeId = null;
  const src = img?.currentSrc || img?.src;
  if (!animeId || !img || !src) return;
  img.classList.add(POSTER_CLASS);
  pending = { animeId, src };
  flightAnimeId = animeId;
}

/** Il poster della card appena cliccata, se porta proprio a questo anime (si legge una volta sola) */
export function takePendingPoster(animeId: number): string | null {
  const poster = pending;
  pending = null;
  return poster && poster.animeId === animeId ? poster.src : null;
}

/** Quanto il poster di ritorno aspetta che la sua card compaia (i dati della lista arrivano dopo) */
const RETURN_WAIT_MS = 1200;

let ghost: HTMLImageElement | null = null;

function isOnScreen(el: Element): boolean {
  const rect = el.getBoundingClientRect();
  return (
    rect.width > 0 &&
    rect.height > 0 &&
    rect.bottom > 0 &&
    rect.right > 0 &&
    rect.top < window.innerHeight &&
    rect.left < window.innerWidth
  );
}

function findCardImage(animeId: number): HTMLImageElement | undefined {
  return [...document.querySelectorAll<HTMLImageElement>(`[data-poster-id="${animeId}"] img`)].find(
    isOnScreen,
  );
}

function cssTime(name: string, fallback: number): number {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const n = parseFloat(value);
  if (Number.isNaN(n)) return fallback;
  return value.endsWith('ms') ? n : n * 1000;
}

function removeGhost(): void {
  ghost?.remove();
  ghost = null;
}

/** Copia del poster fissata sullo schermo, dove stava la copertina */
function createGhost(src: string, rect: DOMRect): HTMLImageElement {
  removeGhost();
  const img = document.createElement('img');
  img.src = src;
  img.alt = '';
  img.className = 'poster-ghost';
  Object.assign(img.style, {
    top: `${rect.top}px`,
    left: `${rect.left}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
  });
  document.body.append(img);
  ghost = img;
  return img;
}

/** La copia vola sulla card appena compare; se non arriva in tempo sfuma */
function flyGhostHome(img: HTMLImageElement, animeId: number): void {
  const easing = getComputedStyle(document.documentElement).getPropertyValue('--ease-out').trim();
  const duration = cssTime('--dur-slow', 450);
  const deadline = performance.now() + RETURN_WAIT_MS;

  const step = () => {
    if (ghost !== img) return; // un'altra navigazione l'ha già tolta
    const card = findCardImage(animeId);
    if (!card) {
      if (performance.now() < deadline) {
        requestAnimationFrame(step);
      } else {
        img
          .animate([{ opacity: 1 }, { opacity: 0 }], { duration: duration / 2, easing })
          .finished.finally(() => ghost === img && removeGhost());
      }
      return;
    }
    const to = card.getBoundingClientRect();
    card.style.opacity = '0';
    img
      .animate(
        [
          {
            top: img.style.top,
            left: img.style.left,
            width: img.style.width,
            height: img.style.height,
          },
          {
            top: `${to.top}px`,
            left: `${to.left}px`,
            width: `${to.width}px`,
            height: `${to.height}px`,
          },
        ],
        { duration, easing, fill: 'forwards' },
      )
      .finished.finally(() => {
        card.style.opacity = '';
        if (ghost === img) removeGhost();
      });
  };
  requestAnimationFrame(step);
}

/**
 * Volo in avanti verso la scheda di `animeId`. Di solito atterra sul poster
 * mostrato mentre la scheda carica; se però i dati arrivano subito (anime già
 * in cache nel backend) la scheda completa può sostituirlo proprio prima che
 * il browser la fotografi. Finché la foto non è fatta, se nessun elemento ha
 * più il nome `poster` lo riceve la copertina vera.
 */
export function landPosterFlight(transition: ViewTransition, animeId: number | null): void {
  const target = flightAnimeId;
  flightAnimeId = null;
  if (!target || target !== animeId) return;

  const ensureLanding = () => {
    if (document.querySelector(`.${POSTER_CLASS}`)) return;
    document.querySelector('img[data-poster-cover]')?.classList.add(POSTER_CLASS);
  };
  // Le callback del MutationObserver girano prima del rendering: arrivano
  // sempre in tempo per la foto della pagina nuova
  const observer = new MutationObserver(ensureLanding);
  observer.observe(document.body, { childList: true, subtree: true });
  transition.updateCallbackDone.then(ensureLanding, () => undefined);
  transition.ready.catch(() => undefined).finally(() => observer.disconnect());
}

/**
 * Lasciando la scheda di `animeId`: la copertina torna nella card dello stesso
 * anime nella pagina d'arrivo. Va chiamata appena la transizione è creata,
 * prima che il browser fotografi la pagina vecchia.
 */
export function preparePosterReturn(transition: ViewTransition, animeId: number): void {
  // Si è cliccata una card (per esempio un consiglio): vale il volo in avanti
  if (pending) return;
  removeGhost();
  const cover = document.querySelector<HTMLImageElement>('img[data-poster-cover]');
  const src = cover?.currentSrc || cover?.src;
  if (!cover || !src || !isOnScreen(cover)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const from = cover.getBoundingClientRect();
  clearPosterTransition();
  cover.classList.add(POSTER_CLASS);

  transition.updateCallbackDone
    .then(() => {
      // Pagina nuova nel DOM, non ancora fotografata: se la card c'è già vola lì
      const card = findCardImage(animeId);
      if (card) {
        card.classList.add(POSTER_CLASS);
        return;
      }
      // Altrimenti il poster resta sospeso dov'era mentre la pagina cambia,
      // e raggiunge la card appena i dati della lista la fanno comparire
      const img = createGhost(src, from);
      img.classList.add(POSTER_CLASS);
      // Transizione annullata (scheda in background, altra navigazione): niente volo
      transition.ready.then(
        () => transition.finished.finally(() => flyGhostHome(img, animeId)),
        () => ghost === img && removeGhost(),
      );
    })
    .catch(() => undefined);
}

/** Dove stava la card cliccata, per pagina (percorso + query) */
const cardAnchors = new Map<string, { animeId: number; index: number; top: number }>();
/** Quanto si aspetta che la card compaia, e per quanto si corregge dopo (immagini e sezioni che arrivano) */
const ANCHOR_WAIT_MS = 3000;
const ANCHOR_SETTLE_MS = 1000;
const ANCHOR_STOP_EVENTS = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;

let stopAnchor: (() => void) | null = null;

function pageKey(): string {
  return location.pathname + location.search;
}

function cardsOf(animeId: number): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>(`[data-poster-id="${animeId}"]`)];
}

/** Al clic su una card: ne ricorda la posizione sullo schermo */
export function rememberCardPosition(animeId: number | null | undefined, card: HTMLElement): void {
  if (!animeId) return;
  cardAnchors.set(pageKey(), {
    animeId,
    index: Math.max(0, cardsOf(animeId).indexOf(card)),
    top: card.getBoundingClientRect().top,
  });
}

/** Ferma una correzione dello scroll ancora in corso (nuova navigazione) */
export function stopCardAnchor(): void {
  stopAnchor?.();
}

/**
 * Tornando indietro dalla scheda di `animeId`: appena la card cliccata c'è,
 * la pagina scorre per rimetterla dov'era, e continua a correggere per poco
 * mentre il resto della pagina si carica. Si ferma se l'utente scorre o tocca.
 */
export function restoreCardPosition(transition: ViewTransition, animeId: number): void {
  transition.updateCallbackDone
    .then(() => {
      const anchor = cardAnchors.get(pageKey());
      if (!anchor || anchor.animeId !== animeId) return;
      stopCardAnchor();

      const start = performance.now();
      let foundAt: number | null = null;
      let frame = 0;
      const stop = () => {
        cancelAnimationFrame(frame);
        ANCHOR_STOP_EVENTS.forEach((type) => removeEventListener(type, stop));
        if (stopAnchor === stop) stopAnchor = null;
      };
      const step = () => {
        const cards = cardsOf(animeId);
        const card = cards[anchor.index] ?? cards[0];
        const now = performance.now();
        if (card) {
          foundAt ??= now;
          const delta = card.getBoundingClientRect().top - anchor.top;
          if (Math.abs(delta) >= 1) {
            window.scrollTo({ top: window.scrollY + delta, behavior: 'instant' });
          }
        }
        const done =
          foundAt !== null ? now - foundAt > ANCHOR_SETTLE_MS : now - start > ANCHOR_WAIT_MS;
        if (done) stop();
        else frame = requestAnimationFrame(step);
      };
      ANCHOR_STOP_EVENTS.forEach((type) => addEventListener(type, stop, { passive: true }));
      stopAnchor = stop;
      // Subito, prima che il browser fotografi la pagina nuova per la transizione
      step();
    })
    .catch(() => undefined);
}

/**
 * Da mettere sul link (o sull'elemento role="link") di una card anime:
 * `<a [routerLink]="…" [appPosterTransition]="anime.mal_id">`.
 */
@Directive({
  selector: '[appPosterTransition]',
  standalone: true,
  host: {
    '[attr.data-poster-id]': 'animeId()',
    '(click)': 'onActivate($event)',
    '(keydown.enter)': 'onActivate($event)',
  },
})
export class PosterTransitionDirective {
  readonly animeId = input<number | null | undefined>(undefined, { alias: 'appPosterTransition' });
  private host = inject<ElementRef<HTMLElement>>(ElementRef);

  onActivate(event: Event): void {
    // Ctrl/Cmd/Maiusc + clic aprono una nuova scheda: qui non cambia pagina
    if (
      event instanceof MouseEvent &&
      (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
    ) {
      return;
    }
    const card = this.host.nativeElement;
    rememberCardPosition(this.animeId(), card);
    preparePosterTransition(this.animeId(), card.querySelector('img'));
  }
}
