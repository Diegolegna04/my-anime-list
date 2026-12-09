import { Directive, ElementRef, inject, input } from '@angular/core';

/*
 * Poster che "vola" dalla card alla copertina della scheda (View Transitions).
 *
 * Il nome `poster` (classe .vt-poster in styles.css) deve stare su un solo
 * elemento per volta, altrimenti il browser salta la transizione: lo riceve
 * solo l'immagine cliccata, e alla fine di ogni transizione viene tolto
 * (app.routes.ts). La scheda, mentre carica, mostra subito lo stesso poster
 * con lo stesso nome, così il volo ha un punto d'arrivo.
 */

const POSTER_CLASS = 'vt-poster';

let pending: { animeId: number; src: string } | null = null;

export function clearPosterTransition(): void {
  document.querySelectorAll(`.${POSTER_CLASS}`).forEach((el) => el.classList.remove(POSTER_CLASS));
}

export function preparePosterTransition(
  animeId: number | null | undefined,
  img: HTMLImageElement | null,
): void {
  clearPosterTransition();
  pending = null;
  const src = img?.currentSrc || img?.src;
  if (!animeId || !img || !src) return;
  img.classList.add(POSTER_CLASS);
  pending = { animeId, src };
}

/** Il poster della card appena cliccata, se porta proprio a questo anime (si legge una volta sola) */
export function takePendingPoster(animeId: number): string | null {
  const poster = pending;
  pending = null;
  return poster && poster.animeId === animeId ? poster.src : null;
}

/**
 * Da mettere sul link (o sull'elemento role="link") di una card anime:
 * `<a [routerLink]="…" [appPosterTransition]="anime.mal_id">`.
 */
@Directive({
  selector: '[appPosterTransition]',
  standalone: true,
  host: {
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
    preparePosterTransition(this.animeId(), this.host.nativeElement.querySelector('img'));
  }
}
