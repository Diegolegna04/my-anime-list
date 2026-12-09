import {
  Component,
  EventEmitter,
  Input,
  OnInit,
  Output,
  OnChanges,
  SimpleChanges,
  ViewChild,
  ElementRef,
  ChangeDetectionStrategy,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SeasonRef, seasonLabel, seasonSlug } from '../../services/anime-utils';
import { LIST_STATUS_META, UserListService } from '../../services/user-list.service';
import { PosterTransitionDirective } from '../../services/shared/poster-transition';
import { scrollBehavior } from '../../services/shared/motion';

/** Stato della prima pagina della stagione, deciso dalla home */
export type SeasonalStatus = 'loading' | 'ready' | 'error';

@Component({
  selector: 'app-seasonal-anime',
  standalone: true,
  imports: [RouterLink, DecimalPipe, PosterTransitionDirective],
  templateUrl: './seasonal-anime.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './seasonal-anime.component.css',
})
export class SeasonalAnimeComponent implements OnInit, OnChanges {
  @Input() seasonalAnimeList: any[] = [];
  /** Stagione mostrata, decisa dalla home (null finché non è nota) */
  @Input() season: SeasonRef | null = null;
  @Input() status: SeasonalStatus = 'ready';
  @Output() retry = new EventEmitter<void>();
  /** Segnaposto mostrati mentre la stagione carica */
  readonly skeletonCards = [0, 1, 2, 3, 4, 5, 6];
  @ViewChild('track') trackRef!: ElementRef<HTMLDivElement>;

  filteredSeasonalAnime: any[] = [];
  titleLanguage: 'english' | 'original' = 'original';

  canScrollPrev = false;
  canScrollNext = true;

  constructor(private userList: UserListService) {}

  /** Segnalino se l'anime è nella lista dell'utente */
  listBadge(animeId: number) {
    const status = this.userList.statusOf(animeId);
    return status ? LIST_STATUS_META[status] : null;
  }

  ngOnInit(): void {
    this.titleLanguage =
      (localStorage.getItem('titleLanguage') as 'english' | 'original') || 'original';
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['seasonalAnimeList'] && this.seasonalAnimeList.length > 0) {
      this.filteredSeasonalAnime = [...this.seasonalAnimeList];
      setTimeout(() => this.updateScrollState(), 0);
    }
  }

  getTitle(anime: any): string {
    return this.titleLanguage === 'english'
      ? anime.title_english || anime.title
      : anime.title || anime.title_english;
  }

  get seasonTag(): string {
    return this.season ? seasonLabel(this.season) : '';
  }

  get seasonLink(): string {
    return this.season ? seasonSlug(this.season) : 'now';
  }

  private scrollByAmount(direction: 1 | -1): void {
    const el = this.trackRef?.nativeElement;
    if (!el) return;

    const scrollAmount = el.clientWidth * 0.9 * direction;
    el.scrollBy({ left: scrollAmount, behavior: scrollBehavior() });
  }

  nextSlide(): void {
    this.scrollByAmount(1);
  }

  prevSlide(): void {
    this.scrollByAmount(-1);
  }

  onScroll(): void {
    this.updateScrollState();
  }

  private updateScrollState(): void {
    const el = this.trackRef?.nativeElement;
    if (!el) return;

    const maxScroll = el.scrollWidth - el.clientWidth;
    this.canScrollPrev = el.scrollLeft > 4;
    this.canScrollNext = el.scrollLeft < maxScroll - 4;
  }

  canGoNext(): boolean {
    // Mentre carica scorrerebbero solo i segnaposto
    return this.status === 'ready' && this.canScrollNext;
  }

  canGoPrev(): boolean {
    return this.status === 'ready' && this.canScrollPrev;
  }
}
