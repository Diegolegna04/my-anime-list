import { Component, OnDestroy, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs';
import { AnimeService } from '../services/anime.service';
import { SeasonRef, seasonSlug, sortSeasonalForHome } from '../services/anime-utils';
import { SeasonService } from '../services/season.service';
import { ToastService } from '../services/toast.service';
import { RandomAnime } from '../components/random-anime/random-anime';
import { HeroSection } from './hero-section/hero-section';
import { TopAnime } from './top-anime/top-anime';
import { SeasonalAnime, SeasonalStatus } from './seasonal-anime/seasonal-anime';
import { GenresHome } from './genres-home/genres-home';

@Component({
  selector: 'app-home',
  standalone: true,
  templateUrl: './home.html',
  styleUrls: ['./home.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RandomAnime, HeroSection, TopAnime, SeasonalAnime, GenresHome],
})
export class Home implements OnInit, OnDestroy {
  animeList: any[] = [];
  seasonalAnimeList: any[] = [];
  /** Stagione mostrata in home: null finché non è stata decisa */
  activeSeason: SeasonRef | null = null;
  /** Slider stagionale: segnaposto mentre carica, "Riprova" se la stagione non arriva */
  seasonalStatus: SeasonalStatus = 'loading';
  isLoading = false;
  /** Prima pagina dei top anime fallita: la sezione mostra "Riprova" */
  topAnimeError = false;
  currentView: 'list' | 'search' = 'list';

  currentPage = 1;

  constructor(
    private router: Router,
    private animeService: AnimeService,
    private seasonService: SeasonService,
    private toastService: ToastService,
  ) {
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => {
      const currentUrl = this.router.url;
      if (currentUrl === '/') {
        localStorage.setItem('homeScrollPos', window.scrollY.toString());
      }
    });
  }

  ngOnInit(): void {
    this.loadTopAnime();
    this.loadSeasonalAnime();
  }

  loadTopAnime(): void {
    this.isLoading = true;
    this.topAnimeError = false;
    this.animeService.getTopAnime(this.currentPage).subscribe({
      next: (response) => {
        this.animeList = [...this.animeList, ...(response.data || [])];
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
        if (this.currentPage === 1) {
          this.topAnimeError = true;
        } else {
          // Così il prossimo "carica altri" riprova la stessa pagina
          this.currentPage--;
          this.toastService.show('Impossibile caricare altri anime, riprova tra poco', 'error');
        }
      },
    });
  }

  loadMoreAnime(): void {
    this.currentPage++;
    this.loadTopAnime();
  }

  loadSeasonalAnime(): void {
    this.seasonalStatus = 'loading';
    this.seasonService.resolveActiveSeason().subscribe(({ season, list, failed }) => {
      this.activeSeason = season;
      this.seasonalAnimeList = sortSeasonalForHome(list);
      this.seasonalStatus = failed ? 'error' : 'ready';
    });
  }

  /** Link del pulsante "Anime Stagionali": "now" finché la stagione non è decisa */
  get activeSeasonSlug(): string {
    return this.activeSeason ? seasonSlug(this.activeSeason) : 'now';
  }

  ngOnDestroy(): void {
    localStorage.setItem('homeScrollPos', window.scrollY.toString());
  }
}
