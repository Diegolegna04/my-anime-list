import { AfterViewInit, Directive, ElementRef, OnDestroy, inject } from '@angular/core';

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
): void {
  if (!el || typeof el.animate !== 'function' || prefersReducedMotion()) return;
  el.animate(keyframes, { easing: EASE_OUT, ...options });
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
