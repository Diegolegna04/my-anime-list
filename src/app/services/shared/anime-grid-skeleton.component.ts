import { Component, Input } from '@angular/core';

/**
 * Card "vuote" con la stessa forma di <app-anime-card>, al posto dello spinner
 * mentre una griglia carica: quando arrivano i dati le card vere entrano a
 * cascata nello stesso punto (styles.css, .anime-grid > *).
 */
@Component({
  selector: 'app-anime-grid-skeleton',
  standalone: true,
  template: `
    <p class="visually-hidden" role="status">{{ label }}</p>
    <div [class]="list ? 'anime-list' : 'anime-grid'" aria-hidden="true">
      @for (n of cards; track n) {
        <div class="card-skeleton" [class.card-skeleton-list]="list" [style.--i]="n">
          <span class="skeleton card-skeleton-img"></span>
          <div class="card-skeleton-body">
            <span class="skeleton card-skeleton-line"></span>
            <span class="skeleton card-skeleton-line card-skeleton-line-short"></span>
            <span class="skeleton card-skeleton-meta"></span>
          </div>
        </div>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
    }

    /* Sotto una griglia già piena ("Carica altri"): stessa distanza tra le righe */
    :host(.after-grid) {
      margin-top: 1.5rem;
    }

    .card-skeleton {
      overflow: hidden;
      border-radius: var(--radius-md);
      background-color: var(--card-bg);
      box-shadow: var(--card-shadow);
    }

    .card-skeleton .skeleton {
      border-radius: 0;
    }

    .card-skeleton-img {
      height: 280px;
    }

    .card-skeleton-body {
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
      padding: 1rem;
    }

    .card-skeleton-body .skeleton {
      border-radius: 6px;
    }

    .card-skeleton-line {
      height: 1rem;
    }

    .card-skeleton-line-short {
      width: 65%;
    }

    .card-skeleton-meta {
      width: 3.5rem;
      height: 1.25rem;
      margin-top: 0.35rem;
    }

    /* Elenco: poster stretto a sinistra, come la card in vista lista */
    .card-skeleton-list {
      display: flex;
      min-height: 150px;
    }

    .card-skeleton-list .card-skeleton-img {
      flex-shrink: 0;
      width: 120px;
      height: auto;
    }

    .card-skeleton-list .card-skeleton-body {
      flex: 1;
      justify-content: center;
    }

    .card-skeleton-list .card-skeleton-line {
      width: 55%;
    }

    @media (max-width: 768px) {
      .card-skeleton-img {
        height: 220px;
      }
    }
  `,
})
export class AnimeGridSkeletonComponent {
  /** Testo per i lettori di schermo */
  @Input() label = 'Caricamento anime...';
  /** Vista lista invece che griglia */
  @Input() list = false;
  @Input() set count(value: number) {
    this.cards = Array.from({ length: value }, (_, i) => i);
  }

  cards = Array.from({ length: 10 }, (_, i) => i);
}
