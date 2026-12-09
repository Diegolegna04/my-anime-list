import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { AnimeCard } from '../../services/shared/anime-card';
import { TitleLanguageToggle } from '../../services/shared/title-language-toggle';
import { SegmentedIndicatorDirective } from '../../services/shared/motion';
import { AnimeGridSkeleton } from '../../services/shared/anime-grid-skeleton';

@Component({
  selector: 'app-top-anime',
  standalone: true,
  imports: [TitleLanguageToggle, AnimeCard, SegmentedIndicatorDirective, AnimeGridSkeleton],
  templateUrl: './top-anime.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './top-anime.css',
})
export class TopAnime {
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
