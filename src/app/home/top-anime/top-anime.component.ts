import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { AnimeCardComponent } from '../../services/shared/anime-card.component';
import { TitleLanguageToggleComponent } from '../../services/shared/title-language-toggle.component';
import { SegmentedIndicatorDirective } from '../../services/shared/motion';
import { AnimeGridSkeletonComponent } from '../../services/shared/anime-grid-skeleton.component';

@Component({
  selector: 'app-top-anime',
  standalone: true,
  imports: [
    TitleLanguageToggleComponent,
    AnimeCardComponent,
    SegmentedIndicatorDirective,
    AnimeGridSkeletonComponent,
  ],
  templateUrl: './top-anime.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './top-anime.component.css',
})
export class TopAnimeComponent {
  @Input() animeList: any[] = [];
  @Input() isLoading = false;
  /** La prima pagina non è arrivata: al posto della griglia vuota si mostra l'errore */
  @Input() hasError = false;
  @Output() loadMore = new EventEmitter<void>();
  @Output() retry = new EventEmitter<void>();

  isGridView = true;
  titleLanguage: 'english' | 'original' = 'original';

  constructor() {
    this.titleLanguage =
      (localStorage.getItem('titleLanguage') as 'english' | 'original') || 'original';
  }

  setTitleLanguage(language: 'english' | 'original'): void {
    this.titleLanguage = language;
    localStorage.setItem('titleLanguage', language);
  }
}
