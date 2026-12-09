import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnChanges,
  SimpleChanges,
  ChangeDetectionStrategy,
} from '@angular/core';

import { RouterLink } from '@angular/router';
import { PosterTransitionDirective } from '../../../services/shared/poster-transition';

export interface RecommendedAnime {
  mal_id: number;
  title: string;
  images: {
    jpg: {
      image_url: string;
    };
  };
}

@Component({
  selector: 'app-recommended-anime-sidebar',
  standalone: true,
  imports: [RouterLink, PosterTransitionDirective],
  templateUrl: './recommended-anime-sidebar.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./recommended-anime-sidebar.component.css'],
})
export class RecommendedAnimeSidebarComponent implements OnChanges {
  @Input() recommendedAnime: RecommendedAnime[] = [];
  @Input() status: 'loading' | 'ready' | 'error' = 'ready';
  @Output() animeClicked = new EventEmitter<number>();
  @Output() retry = new EventEmitter<void>();

  /** Righe segnaposto mostrate durante il caricamento */
  readonly skeletonRows = [1, 2, 3, 4];

  displayedAnime: RecommendedAnime[] = [];
  private itemsToShow = 5;
  private readonly increment = 5;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['recommendedAnime'] && this.recommendedAnime) {
      this.resetDisplay();
    }
  }

  private resetDisplay(): void {
    this.firstNew = 0;
    this.itemsToShow = 5;
    this.updateDisplayedAnime();
  }

  /** Indice del primo consiglio appena aggiunto: la cascata riparte da lì (--i) */
  firstNew = 0;

  private updateDisplayedAnime(): void {
    this.displayedAnime = this.recommendedAnime.slice(0, this.itemsToShow);
  }

  loadMore(): void {
    this.firstNew = this.displayedAnime.length;
    this.itemsToShow += this.increment;
    this.updateDisplayedAnime();
  }
}
