import { Component, DestroyRef, ElementRef, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AnimeService } from '../../services/anime.service';
import { UserAnimeService } from '../../services/userAnimeService.service';
import { ChangeDetectorRef } from '@angular/core';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { TitleLanguageToggleComponent } from '../../services/shared/title-language-toggle.component';
import { FriendService, FriendStats } from '../../services/friend.service';
import { GenreStats, LibraryEntry } from '../../services/userAnimeService.service';
import { GenreStatsComponent, GenreStatsState } from '../../services/shared/genre-stats.component';
import { PosterTransitionDirective } from '../../services/shared/poster-transition';
import { SegmentedIndicatorDirective, animateLayout } from '../../services/shared/motion';

/** Stato salvato nel backend -> etichetta usata dai filtri della pagina */
const STATE_LABELS: Record<string, string> = {
  completed: 'completato',
  watching: 'in visione',
  plan_to_watch: 'da vedere',
  on_hold: 'in pausa',
  dropped: 'droppato',
};

import { AnimeGridSkeletonComponent } from '../../services/shared/anime-grid-skeleton.component';

@Component({
  selector: 'app-watched-anime',
  templateUrl: './watched-anime.component.html',
  standalone: true,
  imports: [
    TitleLanguageToggleComponent,
    AnimeGridSkeletonComponent,
    RouterLink,
    CommonModule,
    GenreStatsComponent,
    PosterTransitionDirective,
    SegmentedIndicatorDirective,
  ],
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./watched-anime.component.css'],
})
export class WatchedAnimeComponent implements OnInit {
  watchedAnime: any[] = [];
  filteredAnime: any[] = [];
  isLoading = true;
  filter = 'all';
  /** Anime di cui si stanno ancora caricando i dettagli */
  pendingDetails = 0;

  titleLanguage: 'english' | 'original' = 'original';

  /** Valorizzato sulla rotta /profile/friends/:username: la pagina mostra la lista dell'amico */
  friendUsername: string | null = null;
  friendStats: FriendStats | null = null;
  friendGenreStats: GenreStats | null = null;
  friendGenreStatsState: GenreStatsState = 'loading';
  /** L'amico non esiste o non è (più) tra gli amici */
  friendNotFound = false;
  /** La propria lista non è arrivata: si mostra l'errore, non una lista vuota */
  loadError = false;
  /** Solo una parte degli stati è arrivata: la lista è incompleta */
  partialError = false;

  constructor(
    private animeService: AnimeService,
    private userAnimeService: UserAnimeService,
    private friendService: FriendService,
    private cdr: ChangeDetectorRef,
    private route: ActivatedRoute,
    private destroyRef: DestroyRef,
    private host: ElementRef<HTMLElement>,
  ) {}

  ngOnInit(): void {
    this.titleLanguage =
      (localStorage.getItem('titleLanguage') as 'english' | 'original') || 'original';

    this.route.queryParams.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      if (params['filter']) {
        this.filter = params['filter'];
      }
    });

    // Da un amico all'altro il componente resta lo stesso: si ricarica al cambio di username
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.friendUsername = params.get('username');
      this.loadWatchedAnime();
      window.scroll(0, 0);
    });
  }

  get isFriendView(): boolean {
    return this.friendUsername !== null;
  }

  loadWatchedAnime(): void {
    this.isLoading = true;
    this.friendNotFound = false;
    this.loadError = false;
    this.partialError = false;
    this.watchedAnime = [];
    this.filteredAnime = [];

    if (this.friendUsername !== null) {
      this.loadFriendLibrary(this.friendUsername);
      return;
    }

    // Una sola richiesta con titoli e copertine già inclusi
    this.userAnimeService
      .getLibrary()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (library) => this.showLibrary(library),
        // Backend senza /library (es. deploy non ancora arrivato): si va per stato
        error: () => this.loadByStatus(),
      });
  }

  private loadFriendLibrary(username: string): void {
    this.friendStats = null;
    // Se nel frattempo si è passati a un altro amico, la risposta vecchia si scarta
    const stillCurrent = () => this.friendUsername === username;
    this.friendService
      .getStats(username)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (stats) => {
          if (!stillCurrent()) return;
          this.friendStats = stats;
          this.cdr.detectChanges();
        },
        error: () => {
          // Le statistiche sono un di più: senza, la lista resta comunque visibile
        },
      });
    this.friendGenreStats = null;
    this.friendGenreStatsState = 'loading';
    this.friendService
      .getGenreStats(username)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (stats) => {
          if (!stillCurrent()) return;
          this.friendGenreStats = stats;
          this.friendGenreStatsState = 'ready';
          this.cdr.detectChanges();
        },
        error: () => {
          if (!stillCurrent()) return;
          this.friendGenreStatsState = 'error';
          this.cdr.detectChanges();
        },
      });
    this.friendService
      .getLibrary(username)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (library) => {
          if (stillCurrent()) this.showLibrary(library);
        },
        error: () => {
          if (!stillCurrent()) return;
          this.isLoading = false;
          this.friendNotFound = true;
          this.cdr.detectChanges();
        },
      });
  }

  private showLibrary(library: LibraryEntry[]): void {
    this.watchedAnime = library
      .filter((entry) => STATE_LABELS[entry.status])
      .map((entry) =>
        this.toEntry(entry, STATE_LABELS[entry.status], entry.anime ? { data: entry.anime } : null),
      );
    this.showLoadedAndFetchMissing();
  }

  /** Vecchio caricamento: lista per stato e dettagli di ogni anime chiesti uno per uno */
  private loadByStatus(): void {
    const byStatus = (status: string) =>
      this.userAnimeService.getAnimeByStatus(status).pipe(
        catchError((error) => {
          console.error(`Errore nel caricamento degli anime "${status}":`, error);
          // null e non []: uno stato fallito non è uno stato vuoto
          return of(null);
        }),
      );

    forkJoin(Object.keys(STATE_LABELS).map(byStatus))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (lists: (any[] | null)[]) => {
          const failed = lists.filter((list) => list === null).length;
          if (failed === lists.length) {
            this.showLoadError();
            return;
          }
          this.partialError = failed > 0;
          const statuses = Object.keys(STATE_LABELS);
          this.watchedAnime = lists.flatMap((list, index) =>
            (list ?? []).map((anime: any) =>
              this.toEntry(anime, STATE_LABELS[statuses[index]], null),
            ),
          );
          this.showLoadedAndFetchMissing();
        },
        error: (error) => {
          console.error('Errore nel caricamento degli anime:', error);
          this.showLoadError();
        },
      });
  }

  private showLoadError(): void {
    this.isLoading = false;
    this.loadError = true;
    this.watchedAnime = [];
    this.filteredAnime = [];
    this.cdr.detectChanges();
  }

  private toEntry(userAnime: any, state: string, details: any): any {
    return {
      id: userAnime.animeId.toString(),
      state,
      episodiVisti: userAnime.episodesWatched || 0,
      details,
      userAnimeData: userAnime,
    };
  }

  /**
   * Mostra subito gli anime che hanno già i dettagli e carica gli altri uno
   * alla volta, partendo da quelli del filtro scelto: la pagina non resta più
   * in caricamento finché non sono arrivati tutti.
   */
  private showLoadedAndFetchMissing(): void {
    this.isLoading = false;
    this.applyFilter();

    const missing = this.watchedAnime
      .filter((anime) => !anime.details)
      .sort((a, b) => Number(b.state === this.filter) - Number(a.state === this.filter));
    this.pendingDetails = missing.length;

    missing.forEach((anime) => {
      this.animeService
        .getAnimeById(anime.id)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (details) => {
            anime.details = details;
            this.pendingDetails--;
            this.applyFilter();
          },
          error: (error) => {
            console.error(`Errore nel recupero dettagli per ID ${anime.id}:`, error);
            this.pendingDetails--;
            this.cdr.detectChanges();
          },
        });
    });
  }

  /** Le card che restano scivolano al nuovo posto, le altre sfumano (animateLayout) */
  setFilter(filter: string): void {
    if (filter === this.filter) return;
    const itemCount = Math.max(this.filteredAnime.length, this.matching(filter).length);
    animateLayout(
      this.host.nativeElement,
      () => {
        this.filter = filter;
        this.applyFilter();
      },
      itemCount,
    );
  }

  /** "Tutti" sono gli anime iniziati: i "Da vedere" hanno il loro filtro
   *  (stesso conteggio del riquadro "Tutti gli anime" del profilo) */
  private matching(filter: string): any[] {
    const loadedAnime = this.watchedAnime.filter((anime) => anime.details);
    return filter === 'all'
      ? loadedAnime.filter((anime) => anime.state !== 'da vedere')
      : loadedAnime.filter((anime) => anime.state === filter);
  }

  applyFilter(): void {
    this.filteredAnime = this.matching(this.filter);

    this.filteredAnime.sort((a, b) => {
      const titleA = this.getTitle(a.details?.data).toLowerCase();
      const titleB = this.getTitle(b.details?.data).toLowerCase();

      if (titleA < titleB) return -1;
      if (titleA > titleB) return 1;
      return 0;
    });

    this.cdr.detectChanges();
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

  goToDetails(id: number): void {
    this.animeService.goToDetails(id);
  }

  refreshData(): void {
    this.loadWatchedAnime();
  }
}
