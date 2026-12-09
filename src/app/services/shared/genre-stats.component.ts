import { Component, computed, input, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GenreStat, GenreStats } from '../userAnimeService.service';

export type GenreStatsState = 'loading' | 'error' | 'ready';

let nextId = 0;

/**
 * Generi più presenti tra gli anime in lista ("Da vedere" esclusi), con barra
 * proporzionale alla percentuale. I dati arrivano già ordinati dal backend
 * (/genre-stats): qui si mostrano solo i primi `limit`.
 * Usato nel profilo e nella libreria di un amico.
 */
@Component({
  selector: 'app-genre-stats',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './genre-stats.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./genre-stats.component.css'],
})
export class GenreStatsComponent {
  readonly stats = input<GenreStats | null>(null);
  readonly state = input<GenreStatsState>('loading');
  readonly title = input('Generi preferiti');
  readonly emptyText = input('Aggiungi anime alla tua lista per scoprire i tuoi generi preferiti.');
  readonly limit = input(5);

  readonly headingId = `genre-stats-title-${nextId++}`;
  readonly skeletonRows = [0, 1, 2];

  readonly top = computed<GenreStat[]>(() => (this.stats()?.genres ?? []).slice(0, this.limit()));
  readonly missing = computed(() => this.stats()?.missing ?? 0);
}
