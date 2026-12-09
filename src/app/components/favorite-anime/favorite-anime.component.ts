import { Component, DestroyRef, ElementRef, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AnimeService } from '../../services/anime.service';
import { UserAnimeService } from '../../services/userAnimeService.service';
import { ChangeDetectorRef } from '@angular/core';

import { TitleLanguageToggleComponent } from '../../services/shared/title-language-toggle.component';
import { PosterTransitionDirective } from '../../services/shared/poster-transition';
import { animateLayout } from '../../services/shared/motion';
import { ToastService } from '../../services/toast.service';

import { AnimeGridSkeletonComponent } from '../../services/shared/anime-grid-skeleton.component';

@Component({
  selector: 'app-favorite-anime',
  templateUrl: './favorite-anime.component.html',
  standalone: true,
  imports: [TitleLanguageToggleComponent, PosterTransitionDirective, AnimeGridSkeletonComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./favorite-anime.component.css'],
})
export class FavoriteAnimeComponent implements OnInit {
  favoriteAnime: any[] = [];
  isLoading = true;
  titleLanguage: 'english' | 'original' = 'original';
  isGridView = true;

  /** Anime di cui si stanno ancora caricando i dettagli */
  pendingDetails = 0;
  /** Tutti i preferiti, anche quelli ancora senza dettagli */
  private allFavorites: any[] = [];

  constructor(
    private animeService: AnimeService,
    private userAnimeService: UserAnimeService,
    private cdr: ChangeDetectorRef,
    private destroyRef: DestroyRef,
    private host: ElementRef<HTMLElement>,
    private toastService: ToastService,
  ) {}

  ngOnInit(): void {
    this.titleLanguage =
      (localStorage.getItem('titleLanguage') as 'english' | 'original') || 'original';
    this.loadFavoriteAnime();
    window.scroll(0, 0);
  }

  loadFavoriteAnime(): void {
    this.isLoading = true;
    this.favoriteAnime = [];

    // Una sola richiesta con titoli e copertine già inclusi
    this.userAnimeService
      .getLibrary()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (library) => {
          this.showLoadedAndFetchMissing(
            library
              .filter((entry) => entry.isFavorite)
              .map((entry) => ({
                id: entry.animeId.toString(),
                userAnimeData: entry,
                details: entry.anime ? { data: entry.anime } : null,
              })),
          );
        },
        // Backend senza /library (es. deploy non ancora arrivato): solo i preferiti
        error: () => this.loadFromFavorites(),
      });
  }

  private loadFromFavorites(): void {
    this.userAnimeService
      .getFavorites()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (favorites) => {
          this.showLoadedAndFetchMissing(
            (favorites || []).map((favorite: any) => ({
              id: favorite.animeId.toString(),
              userAnimeData: favorite,
              details: null,
            })),
          );
        },
        error: (error) => {
          console.error('Errore nel caricamento dei preferiti:', error);
          this.isLoading = false;
          this.favoriteAnime = [];
        },
      });
  }

  /** Mostra subito i preferiti con i dettagli e carica gli altri man mano */
  private showLoadedAndFetchMissing(entries: any[]): void {
    this.allFavorites = entries;
    this.isLoading = false;
    this.sortFavorites();

    const missing = entries.filter((anime) => !anime.details);
    this.pendingDetails = missing.length;
    missing.forEach((anime) => {
      this.animeService
        .getAnimeById(anime.id)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (details) => {
            anime.details = details;
            this.pendingDetails--;
            this.sortFavorites();
            this.cdr.detectChanges();
          },
          error: (error) => {
            console.error(`Errore nel recupero dettagli per ID ${anime.id}:`, error);
            this.pendingDetails--;
            this.cdr.detectChanges();
          },
        });
    });
  }

  private sortFavorites(): void {
    this.favoriteAnime = this.allFavorites
      .filter((anime) => anime.details) // Solo anime con dettagli caricati
      .sort((a, b) => {
        const titleA = this.getTitle(a.details?.data).toLowerCase();
        const titleB = this.getTitle(b.details?.data).toLowerCase();
        return titleA.localeCompare(titleB);
      });
  }

  goToDetails(id: number): void {
    this.animeService.goToDetails(id);
  }

  toggleView(): void {
    this.isGridView = !this.isGridView;
  }

  toggleTitleLanguage(): void {
    this.titleLanguage = this.titleLanguage === 'english' ? 'original' : 'english';
    localStorage.setItem('titleLanguage', this.titleLanguage);
    this.cdr.detectChanges();
  }

  getTitle(anime: any): string {
    if (!anime) return '';
    const englishTitle = anime.title_english || '';
    const originalTitle = anime.title || '';

    if (this.titleLanguage === 'english') {
      return englishTitle || originalTitle;
    } else {
      return originalTitle || englishTitle;
    }
  }

  refreshData(): void {
    this.loadFavoriteAnime();
  }

  /** La card esce subito e le altre si ricompattano; se il server rifiuta, la lista si ricarica */
  removeFromFavorites(animeId: number): void {
    animateLayout(
      this.host.nativeElement,
      () => {
        this.allFavorites = this.allFavorites.filter(
          (anime) => anime.details?.data?.mal_id !== animeId,
        );
        this.sortFavorites();
        this.cdr.detectChanges();
      },
      this.favoriteAnime.length,
    );

    this.userAnimeService.toggleFavorite(animeId).subscribe({
      error: (error) => {
        console.error('Errore nella rimozione dai preferiti:', error);
        this.toastService.show('Non sono riuscito a togliere il preferito. Riprova.', 'error');
        this.loadFavoriteAnime();
      },
    });
  }
}
