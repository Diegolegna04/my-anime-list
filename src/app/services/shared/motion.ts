import {
  AfterViewInit,
  Directive,
  ElementRef,
  Input,
  NgZone,
  OnChanges,
  OnDestroy,
  inject,
} from '@angular/core';

/** Stessa curva di --ease-out in styles.css */
export const EASE_OUT = 'cubic-bezier(0.16, 1, 0.3, 1)';

export function prefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Scorrimento via JS: liscio, ma secco con reduced-motion (la regola CSS non lo copre) */
export function scrollBehavior(): ScrollBehavior {
  return prefersReducedMotion() ? 'auto' : 'smooth';
}

/**
 * Micro-animazione con la Web Animations API. La regola globale di styles.css
 * su prefers-reduced-motion non tocca queste animazioni: il controllo è qui.
 * Si possono rilanciare a ogni clic senza trucchi sulle classi.
 */
export function playMotion(
  el: Element | null | undefined,
  keyframes: Keyframe[],
  options: KeyframeAnimationOptions,
): Animation | null {
  if (!el || typeof el.animate !== 'function' || prefersReducedMotion()) return null;
  return el.animate(keyframes, { easing: EASE_OUT, ...options });
}

/**
 * Indicatore che scivola sotto l'opzione attiva di ogni .segmented
 * (griglia/lista, filtri, ordinamento, lingua dei titoli). Il selettore è la
 * classe stessa: basta importare la direttiva nel componente. Senza
 * ResizeObserver resta lo sfondo pieno sul pulsante attivo, come prima.
 */
// Selettore di classe voluto: ogni .segmented già scritto riceve l'indicatore senza attributi in più
// eslint-disable-next-line @angular-eslint/directive-selector
@Directive({ selector: '.segmented', standalone: true })
export class SegmentedIndicatorDirective implements AfterViewInit, OnDestroy {
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private indicator: HTMLSpanElement | null = null;
  private mutations: MutationObserver | null = null;
  private resizes: ResizeObserver | null = null;
  private frame = 0;

  ngAfterViewInit(): void {
    const host = this.host.nativeElement;
    if (typeof ResizeObserver === 'undefined' || typeof MutationObserver === 'undefined') return;

    const indicator = document.createElement('span');
    indicator.className = 'segmented-indicator';
    indicator.setAttribute('aria-hidden', 'true');
    host.prepend(indicator);
    host.classList.add('has-indicator');
    this.indicator = indicator;

    // Pulsante attivo cambiato (classe o aria-pressed), pulsanti aggiunti, testo o larghezza diversi
    this.mutations = new MutationObserver(() => this.schedule());
    this.mutations.observe(host, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['class', 'aria-pressed'],
    });
    this.resizes = new ResizeObserver(() => this.schedule());
    this.resizes.observe(host);

    // Prima posizione senza transizione, poi l'indicatore scivola
    this.update();
    requestAnimationFrame(() => indicator.classList.add('is-ready'));
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.frame);
    this.mutations?.disconnect();
    this.resizes?.disconnect();
  }

  private schedule(): void {
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => this.update());
  }

  private update(): void {
    const indicator = this.indicator;
    if (!indicator) return;
    const active = this.host.nativeElement.querySelector<HTMLElement>(
      ':scope > button.active, :scope > button[aria-pressed="true"]',
    );
    if (!active) {
      indicator.style.opacity = '0';
      return;
    }
    indicator.style.opacity = '1';
    indicator.style.width = `${active.offsetWidth}px`;
    indicator.style.height = `${active.offsetHeight}px`;
    indicator.style.transform = `translate(${active.offsetLeft}px, ${active.offsetTop}px)`;
  }
}

/**
 * Porta `el` dall'altezza `from` a quella che ha adesso, dopo che il suo
 * contenuto è cambiato (form che si allunga, pannello che cambia vista).
 */
export function growFrom(el: HTMLElement | null | undefined, from: number): void {
  if (!el) return;
  const to = el.offsetHeight;
  if (Math.abs(to - from) < 2) return;
  playMotion(
    el,
    [
      { height: `${from}px`, overflow: 'hidden' },
      { height: `${to}px`, overflow: 'hidden' },
    ],
    { duration: 300 },
  );
}

/** Scossa breve e una sola volta su un form rifiutato */
export function shake(el: Element | null | undefined): void {
  playMotion(
    el,
    [
      { transform: 'translateX(0)' },
      { transform: 'translateX(-4px)' },
      { transform: 'translateX(4px)' },
      { transform: 'translateX(-3px)' },
      { transform: 'translateX(0)' },
    ],
    { duration: 300, easing: 'ease-in-out' },
  );
}

/** Dissolvenza in entrata di un testo appena cambiato */
export function fadeInNow(...els: (Element | null | undefined)[]): void {
  for (const el of els) playMotion(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
}

/** Oltre questo numero di elementi il riordino animato costerebbe troppo: si cambia e basta */
const LAYOUT_MAX_ITEMS = 100;

/**
 * Cambio di layout animato (rimozione, filtro, riordino) con una View Transition
 * locale. Dentro `scope` ogni `.vt-item` riceve un nome proprio
 * (`view-transition-name: match-element`, styles.css): gli elementi che restano
 * scivolano al nuovo posto, quelli tolti sfumano, quelli nuovi compaiono.
 * `update` deve aggiornare il DOM in modo sincrono (es. `cdr.detectChanges()`).
 * `itemCount`: quanti elementi avrà la lista più lunga tra prima e dopo.
 * Senza supporto, con reduced-motion o con troppi elementi il cambio è immediato.
 */
export function animateLayout(
  scope: HTMLElement | null | undefined,
  update: () => void,
  itemCount = 0,
): void {
  const doc = scope?.ownerDocument;
  if (
    !scope ||
    !doc ||
    typeof doc.startViewTransition !== 'function' ||
    typeof CSS === 'undefined' ||
    !CSS.supports('view-transition-name', 'match-element') ||
    prefersReducedMotion() ||
    itemCount > LAYOUT_MAX_ITEMS ||
    scope.querySelectorAll('.vt-item').length > LAYOUT_MAX_ITEMS
  ) {
    update();
    return;
  }

  const root = doc.documentElement;
  root.classList.add('vt-layout');
  scope.classList.add('vt-layout-scope');
  const cleanup = () => {
    root.classList.remove('vt-layout');
    scope.classList.remove('vt-layout-scope');
  };
  const transition = doc.startViewTransition(update);
  // Una navigazione del router può interrompere la transizione: niente errori in console
  transition.ready.catch(() => undefined);
  transition.finished.then(cleanup, cleanup);
}

/**
 * Numero che conta fino al valore nuovo invece di scattare (statistiche del
 * profilo). Scrive da sé il testo dell'elemento: non serve interpolarlo.
 * Con reduced-motion il valore arriva subito.
 */
@Directive({ selector: '[appCountUp]', standalone: true })
export class CountUpDirective implements OnChanges, OnDestroy {
  @Input({ required: true }) appCountUp = 0;

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly zone = inject(NgZone);
  private shown = 0;
  private frame = 0;

  ngOnChanges(): void {
    const target = Number(this.appCountUp) || 0;
    const from = this.shown;
    cancelAnimationFrame(this.frame);
    if (from === target || prefersReducedMotion() || typeof requestAnimationFrame !== 'function') {
      this.render(target);
      return;
    }
    const duration = 600;
    const start = performance.now();
    // Un frame per volta fuori da Angular: il conteggio non rilancia il change detection
    this.zone.runOutsideAngular(() => {
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 4);
        this.render(Math.round(from + (target - from) * eased));
        if (t < 1) this.frame = requestAnimationFrame(step);
      };
      this.frame = requestAnimationFrame(step);
    });
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.frame);
  }

  private render(value: number): void {
    this.shown = value;
    this.el.nativeElement.textContent = String(value);
  }
}
