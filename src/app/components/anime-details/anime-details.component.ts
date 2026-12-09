import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectorRef,
  ChangeDetectionStrategy,
  ElementRef,
  ViewChild,
} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';

import { Observable, Subject, concat, finalize, last, takeUntil } from 'rxjs';
import { AnimeService } from '../../services/anime.service';
import { withCleanSynopsis } from '../../services/anime-utils';
import { takePendingPoster } from '../../services/shared/poster-transition';
import { playMotion } from '../../services/shared/motion';
import { UserAnime, UserAnimeService } from '../../services/userAnimeService.service';
import { AnimeInfoCardComponent } from './anime-info-card/anime-info-card.component';
import {
  AnimeStateManagerComponent,
  AnimeState,
  STATE_LABELS,
} from './anime-state-manager/anime-state-manager.component';
import {
  EpisodesTrackerComponent,
  EpisodesSaveStatus,
} from './episodes-tracker/episodes-tracker.component';
import { StarRatingComponent } from './star-rating/star-rating.component';
import { FavoriteToggleComponent } from './favorite-toggle/favorite-toggle.component';
import { NewsListComponent } from './news-list/news-list.component';
import { RecommendedAnimeSidebarComponent } from './recommended-anime-sidebar/recommended-anime-sidebar.component';
import { ToastService } from '../../services/toast.service';
import { AuthService } from '../../services/auth.service';
import { ListStatus, UserListService } from '../../services/user-list.service';

/** Stato di un blocco caricato a parte (consigli, streaming) */
export type LoadStatus = 'loading' | 'ready' | 'error';

@Component({
  selector: 'app-anime-details',
  templateUrl: './anime-details.component.html',
  styleUrls: ['./anime-details.component.css'],
  imports: [
    RouterLink,
    AnimeInfoCardComponent,
    AnimeStateManagerComponent,
    EpisodesTrackerComponent,
    StarRatingComponent,
    FavoriteToggleComponent,
    NewsListComponent,
    RecommendedAnimeSidebarComponent,
  ],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
})
export class AnimeDetailsComponent implements OnInit, OnDestroy {
  animeId = 0;
  animeDetails: any = null;
  recommendedAnime: any[] = [];
  recommendedStatus: LoadStatus = 'loading';
  animeStreaming: any[] = [];
  streamingStatus: LoadStatus = 'loading';
  isLoggedIn = false;
  news: any[] = [];
  newsStatus: LoadStatus = 'loading';
  userAnimeData: UserAnime | null = null;
  animeState: AnimeState = 'non visto';
  voto = 0;
  preferito = false;
  episodiVisti = 0;
  /** Esito dell'ultimo salvataggio episodi, mostrato nel tracker (niente toast a ogni +1) */
  episodesSaveStatus: EpisodesSaveStatus = 'idle';
  inEvidenza = false;
  titleLanguage: 'english' | 'original' = 'original';
  isTranslating = false;
  isLoadingUserData = true;
  isLoadingAnimeData = true;
  /** Perché la scheda non è arrivata: id inesistente (404) o servizio che non risponde */
  loadError: 'not-found' | 'unavailable' | null = null;
  /** Poster della card cliccata: si vede subito mentre la scheda carica (e fa da arrivo al volo del poster) */
  posterPreview: string | null = null;
  /** Su telefono la sinossi parte chiusa a 6 righe */
  synopsisExpanded = false;

  @ViewChild('titleEl') private titleEl?: ElementRef<HTMLElement>;
  @ViewChild('synopsisEl') private synopsisEl?: ElementRef<HTMLElement>;
  private destroy$ = new Subject<void>();
  /** Un "Annulla" può arrivare dal toast quando la scheda è già chiusa */
  private destroyed = false;
  /** Emette a ogni cambio di id e alla distruzione: annulla le richieste dell'anime precedente */
  private reload$ = new Subject<void>();

  constructor(
    private route: ActivatedRoute,
    private http: HttpClient,
    private animeService: AnimeService,
    private userAnimeService: UserAnimeService,
    private cdr: ChangeDetectorRef,
    private toastService: ToastService,
    private authService: AuthService,
    private userList: UserListService,
  ) {}

  ngOnInit(): void {
    this.initializeTitleLanguage();
    this.authService.accessoEffettuato$.pipe(takeUntil(this.destroy$)).subscribe((loggedIn) => {
      this.isLoggedIn = loggedIn;
      this.cdr.markForCheck();
    });
    this.subscribeToRouteChanges();
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.reload$.next();
    this.reload$.complete();
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initializeTitleLanguage(): void {
    this.titleLanguage =
      (localStorage.getItem('titleLanguage') as 'english' | 'original') || 'original';
  }

  private subscribeToRouteChanges(): void {
    this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      const id = Number(params.get('id'));
      if (id && id !== this.animeId) {
        this.animeId = id;
        this.loadAllData();
      }
    });
  }

  /** "Riprova" dallo stato di errore: ricarica tutta la scheda */
  retryLoad(): void {
    this.loadAllData();
  }

  private loadAllData(): void {
    this.reload$.next();
    this.isLoadingAnimeData = true;
    this.loadError = null;
    this.posterPreview = takePendingPoster(this.animeId);
    this.synopsisExpanded = false;
    this.isLoadingUserData = true;
    this.episodesSaveStatus = 'idle';
    this.loadAnimeDetails();
    this.loadRecommendedAnime();
    this.loadStreaming();
    this.loadAnimeNews();
    this.loadUserAnimeData();
  }

  private loadAnimeDetails(): void {
    const id = this.animeId;
    this.animeService
      .getAnimeDetails(id)
      .pipe(
        takeUntil(this.reload$),
        finalize(() => {
          if (id !== this.animeId) return;
          this.isLoadingAnimeData = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (response) => {
          this.animeDetails = withCleanSynopsis(response.data);
        },
        error: (error: HttpErrorResponse) => {
          console.error('Errore caricamento anime:', error);
          this.animeDetails = null;
          this.loadError = error?.status === 404 ? 'not-found' : 'unavailable';
        },
      });
  }

  /** Sopra questa lunghezza su telefono la sinossi si chiude con "Leggi tutto" */
  get isSynopsisLong(): boolean {
    return (this.animeDetails?.synopsis?.length ?? 0) > 350;
  }

  loadRecommendedAnime(): void {
    this.recommendedStatus = 'loading';
    this.animeService
      .getRecommendations(this.animeId)
      .pipe(takeUntil(this.reload$))
      .subscribe({
        next: (response) => {
          this.recommendedAnime = (response.data || []).map((rec) => rec.entry);
          this.recommendedStatus = 'ready';
          this.cdr.markForCheck();
        },
        error: (error) => {
          console.error('Errore caricamento raccomandazioni:', error);
          this.recommendedAnime = [];
          this.recommendedStatus = 'error';
          this.cdr.markForCheck();
        },
      });
  }

  private loadStreaming(): void {
    this.streamingStatus = 'loading';
    this.animeService
      .getStreaming(this.animeId)
      .pipe(takeUntil(this.reload$))
      .subscribe({
        next: (response) => {
          this.animeStreaming = Array.isArray(response.data) ? response.data : [];
          this.streamingStatus = 'ready';
          this.cdr.markForCheck();
        },
        error: (error) => {
          console.error('Errore caricamento streaming:', error);
          this.animeStreaming = [];
          this.streamingStatus = 'error';
          this.cdr.markForCheck();
        },
      });
  }

  loadAnimeNews(): void {
    this.newsStatus = 'loading';
    this.animeService
      .getNews(this.animeId)
      .pipe(takeUntil(this.reload$))
      .subscribe({
        next: (response) => {
          this.news = response.data || [];
          this.newsStatus = 'ready';
          this.cdr.markForCheck();
        },
        error: (error) => {
          console.error('Errore caricamento news:', error);
          this.news = [];
          this.newsStatus = 'error';
          this.cdr.markForCheck();
        },
      });
  }

  private loadUserAnimeData(): void {
    this.isLoadingUserData = true;

    const id = this.animeId;
    this.userAnimeService
      .getAnimeStatus(id)
      .pipe(
        takeUntil(this.reload$),
        finalize(() => {
          if (id !== this.animeId) return;
          this.isLoadingUserData = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (userData) => {
          this.mapUserDataToLocalState(userData);
        },
        error: () => {
          this.initializeDefaultState();
        },
      });
  }

  private mapUserDataToLocalState(userData: UserAnime): void {
    if (!userData) {
      this.initializeDefaultState();
      return;
    }

    const statusMap: Record<string, AnimeState> = {
      watching: 'in visione',
      completed: 'completato',
      plan_to_watch: 'da vedere',
      dropped: 'droppato',
      on_hold: 'in pausa',
    };

    this.userAnimeData = userData;
    this.animeState = statusMap[userData.status] || 'non visto';
    this.voto = userData.rating || 0;
    this.preferito = userData.isFavorite || false;
    this.inEvidenza = userData.inEvidenza || false;
    this.episodiVisti = userData.episodesWatched || 0;
  }

  private initializeDefaultState(): void {
    this.userAnimeData = null;
    this.animeState = 'non visto';
    this.voto = 0;
    this.preferito = false;
    this.inEvidenza = false;
    this.episodiVisti = 0;
  }

  getDisplayedTitle(): string {
    if (!this.animeDetails) return '';
    if (this.titleLanguage === 'english') {
      return this.animeDetails.title_english || this.animeDetails.title;
    } else {
      return this.animeDetails.title || this.animeDetails.title_english;
    }
  }

  /**
   * La sinossi si allunga o si accorcia fino alla nuova altezza invece di
   * scattare. In chiusura il testo resta intero finché l'altezza non è scesa,
   * poi arriva il troncamento con i puntini.
   */
  toggleSynopsis(el: HTMLElement): void {
    const from = el.offsetHeight;
    const resize = (to: number, done: () => void) => {
      const animation = playMotion(el, [{ height: `${from}px` }, { height: `${to}px` }], {
        duration: 300,
      });
      if (!animation) return done();
      el.style.overflow = 'hidden';
      const finish = () => {
        el.style.overflow = '';
        done();
      };
      animation.finished.then(finish, finish);
    };

    if (!this.synopsisExpanded) {
      this.synopsisExpanded = true;
      this.cdr.detectChanges();
      resize(el.offsetHeight, () => undefined);
      return;
    }

    el.classList.add('collapsed');
    const to = el.offsetHeight;
    el.classList.remove('collapsed');
    resize(to, () => {
      this.synopsisExpanded = false;
      this.cdr.detectChanges();
    });
  }

  /** Il testo tradotto entra in dissolvenza al posto dell'originale */
  private fadeInText(el: ElementRef<HTMLElement> | undefined): void {
    playMotion(el?.nativeElement, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
  }

  onTranslateRequested(): void {
    if (this.isTranslating || !this.animeDetails) return;
    this.isTranslating = true;
    this.translateText();
  }

  private translateText(): void {
    const apiUrl = 'https://api.mymemory.translated.net/get';
    const maxLength = 500;

    const translate = (text: string, callback: (translated: string) => void) => {
      if (!text) return;

      const parts: string[] = [];
      for (let i = 0; i < text.length; i += maxLength) {
        parts.push(text.substring(i, i + maxLength));
      }

      const translatedParts: string[] = [];
      let completedRequests = 0;

      parts.forEach((part, index) => {
        const params = { q: part, langpair: 'en|it' };

        this.http
          .get<any>(apiUrl, { params })
          .pipe(takeUntil(this.destroy$))
          .subscribe({
            next: (response) => {
              translatedParts[index] = response.responseData.translatedText;
              completedRequests++;
              if (completedRequests === parts.length) {
                callback(translatedParts.join(' '));
              }
            },
            error: (error) => {
              console.error('Errore nella traduzione:', error);
              this.isTranslating = false;
              this.cdr.markForCheck();
            },
          });
      });
    };

    let completedTranslations = 0;
    const checkComplete = () => {
      completedTranslations++;
      if (completedTranslations === 2) {
        this.isTranslating = false;
        this.cdr.markForCheck();
      }
    };

    translate(this.animeDetails.title, (translatedTitle) => {
      this.animeDetails.title = translatedTitle;
      this.fadeInText(this.titleEl);
      checkComplete();
    });

    translate(this.animeDetails.synopsis, (translatedSynopsis) => {
      this.animeDetails.synopsis = translatedSynopsis;
      this.fadeInText(this.synopsisEl);
      checkComplete();
    });
  }

  onStateChanged(newState: AnimeState): void {
    const backendStatusMap: Record<AnimeState, string> = {
      'in visione': 'watching',
      completato: 'completed',
      'da vedere': 'plan_to_watch',
      droppato: 'dropped',
      'in pausa': 'on_hold',
      'non visto': 'plan_to_watch',
    };

    const backendStatus = backendStatusMap[newState];
    const previousState = this.animeState;

    if (newState === 'non visto' && this.userAnimeData) {
      this.removeAnimeFromDatabase(previousState);
      return;
    }

    this.animeState = newState;
    if (newState !== 'in visione') {
      // Il tracker sparisce: quando ricompare non deve mostrare un "Salvato" vecchio
      this.episodesSaveStatus = 'idle';
    }

    this.userAnimeService
      .updateAnimeStatus(this.animeId, backendStatus)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.userAnimeData = response;
          this.userList.setStatus(this.animeId, backendStatus as ListStatus);
          this.toastService.show(
            previousState === 'non visto'
              ? `Aggiunto alla tua lista: ${STATE_LABELS[newState]}`
              : `Stato aggiornato: ${STATE_LABELS[newState]}`,
            'success',
          );

          if (newState === 'completato') {
            // Usa i dettagli già caricati se disponibili,
            // altrimenti li recupera da Jikan prima di aggiornare
            if (this.animeDetails?.episodes > 0) {
              this.syncCompletedEpisodes(this.animeDetails.episodes);
            } else {
              this.animeService
                .getAnimeDetails(this.animeId)
                .pipe(takeUntil(this.reload$))
                .subscribe({
                  next: (res) => {
                    const totalEpisodes = res.data?.episodes || 0;
                    if (totalEpisodes > 0) {
                      this.animeDetails = withCleanSynopsis(res.data);
                      this.syncCompletedEpisodes(totalEpisodes);
                    }
                  },
                  error: () => {
                    console.error('Impossibile recuperare il numero di episodi');
                  },
                });
            }
          }

          this.cdr.markForCheck();
        },
        error: (error) => {
          console.error('Errore aggiornamento stato:', error);
          this.animeState = previousState;
          this.toastService.show('Non sono riuscito a salvare lo stato. Riprova.', 'error');
          this.cdr.markForCheck();
        },
      });
  }

  // Aggiorna episodi sia in memoria che nel DB
  private syncCompletedEpisodes(totalEpisodes: number): void {
    this.episodiVisti = totalEpisodes;
    this.userAnimeService
      .updateEpisodesWatched(this.animeId, totalEpisodes)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (updatedAnime) => {
          this.userAnimeData = updatedAnime;
          this.cdr.markForCheck();
        },
        error: (error) => {
          console.error('Errore aggiornamento episodi al completamento:', error);
          this.toastService.show('Stato salvato, ma non il numero di episodi. Riprova.', 'error');
          this.cdr.markForCheck();
        },
      });
  }

  private removeAnimeFromDatabase(previousState: AnimeState): void {
    const removed = this.userAnimeData;
    const animeId = this.animeId;
    this.userAnimeService
      .removeAnime(animeId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.initializeDefaultState();
          this.userList.setStatus(animeId, null);
          this.toastService.show(
            'Rimosso dalla tua lista',
            'success',
            removed
              ? { label: 'Annulla', run: () => this.restoreRemovedAnime(removed) }
              : undefined,
          );
          this.cdr.markForCheck();
        },
        error: (error) => {
          console.error('Errore rimozione anime:', error);
          this.animeState = previousState;
          this.toastService.show('Non sono riuscito a rimuoverlo dalla lista. Riprova.', 'error');
          this.cdr.markForCheck();
        },
      });
  }

  /**
   * "Annulla" dopo "Non in lista": rimette stato, episodi, voto, preferito ed
   * evidenza, una richiesta dopo l'altra (il backend non ha un ripristino unico).
   * L'ordine in evidenza non si recupera: l'anime torna in fondo.
   */
  private restoreRemovedAnime(removed: UserAnime): void {
    const animeId = removed.animeId;
    const steps: Observable<UserAnime>[] = [
      this.userAnimeService.updateAnimeStatus(animeId, removed.status),
    ];
    if (removed.episodesWatched > 0) {
      steps.push(this.userAnimeService.updateEpisodesWatched(animeId, removed.episodesWatched));
    }
    if (removed.rating > 0) {
      steps.push(this.userAnimeService.updateRating(animeId, removed.rating));
    }
    if (removed.isFavorite) steps.push(this.userAnimeService.toggleFavorite(animeId));
    if (removed.inEvidenza) steps.push(this.userAnimeService.toggleInEvidenza(animeId));

    // Niente takeUntil: il ripristino va concluso anche se nel frattempo si lascia la scheda
    concat(...steps)
      .pipe(last())
      .subscribe({
        next: (restored) => {
          this.userList.setStatus(animeId, restored.status as ListStatus);
          if (this.isShowing(animeId)) {
            this.mapUserDataToLocalState(restored);
            this.cdr.markForCheck();
          }
          this.toastService.show('Rimesso nella tua lista', 'success');
        },
        error: (error) => {
          console.error('Errore nel ripristino:', error);
          if (this.isShowing(animeId)) this.loadUserAnimeData();
          this.toastService.show(
            "Non sono riuscito a rimetterlo nella lista com'era. Controlla la scheda.",
            'error',
          );
        },
      });
  }

  /** La scheda è ancora aperta su questo anime (non chiusa, non passata a un altro) */
  private isShowing(animeId: number): boolean {
    return !this.destroyed && animeId === this.animeId;
  }

  /** "Annulla" dopo "Azzera": rimette gli episodi di prima, anche a scheda chiusa */
  private undoEpisodesReset(animeId: number, previous: number): void {
    if (this.isShowing(animeId)) {
      this.onEpisodesUpdated(previous);
      return;
    }
    this.userAnimeService.updateEpisodesWatched(animeId, previous).subscribe({
      next: () => this.toastService.show(`Episodi rimessi a ${previous}`, 'success'),
      error: () =>
        this.toastService.show('Non sono riuscito a rimettere gli episodi. Riprova.', 'error'),
    });
  }

  onEpisodesUpdated(episodes: number): void {
    this.episodiVisti = episodes;

    const maxEpisodes = this.animeDetails?.episodes || 0;

    if (maxEpisodes > 0 && episodes >= maxEpisodes) {
      this.onStateChanged('completato');
      return;
    }

    this.updateEpisodesInDatabase(episodes);
  }

  private updateEpisodesInDatabase(episodes: number): void {
    if (!this.userAnimeData && this.animeState === 'non visto') {
      this.onStateChanged('in visione');
    }
    // Episodi salvati prima di questo cambio: servono ad "Annulla" dopo un azzeramento
    const previous = this.userAnimeData?.episodesWatched ?? 0;
    const animeId = this.animeId;

    this.episodesSaveStatus = 'saving';
    this.userAnimeService
      .updateEpisodesWatched(this.animeId, episodes)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.userAnimeData = response;
          this.episodesSaveStatus = 'saved';
          if (episodes === 0 && previous > 0) {
            // L'unico salvataggio episodi con un toast: azzerare si fa con un tocco
            this.toastService.show('Progresso azzerato', 'info', {
              label: 'Annulla',
              run: () => this.undoEpisodesReset(animeId, previous),
            });
          }
          this.cdr.markForCheck();
        },
        error: (error) => {
          console.error('Errore aggiornamento episodi:', error);
          this.episodesSaveStatus = 'error';
          this.toastService.show('Non sono riuscito a salvare gli episodi. Riprova.', 'error');
          // Ricarica il valore salvato davvero, così il campo non mostra un numero falso
          this.loadUserAnimeData();
        },
      });
  }

  onRatingChanged(rating: number): void {
    // Voto consentito solo se l'anime è completato
    if (this.animeState !== 'completato') return;

    const previousRating = this.voto;
    this.voto = rating;

    this.userAnimeService
      .updateRating(this.animeId, rating)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.userAnimeData = response;
          this.toastService.show(
            rating > 0 ? `Voto salvato: ${rating}/10` : 'Voto rimosso',
            'success',
          );
          this.cdr.markForCheck();
        },
        error: (error) => {
          console.error('Errore aggiornamento voto:', error);
          this.voto = previousRating;
          this.toastService.show('Non sono riuscito a salvare il voto. Riprova.', 'error');
          this.cdr.markForCheck();
        },
      });
  }

  onFavoriteToggled(): void {
    this.userAnimeService
      .toggleFavorite(this.animeId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.preferito = response.isFavorite;
          this.userAnimeData = response;
          this.toastService.show(
            response.isFavorite ? 'Aggiunto ai preferiti' : 'Rimosso dai preferiti',
            'success',
          );
          this.cdr.markForCheck();
        },
        error: () => {
          this.toastService.show("Errore durante l'aggiornamento dei preferiti", 'error');
          this.cdr.markForCheck();
        },
      });
  }

  onInEvidenzaChanged(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.onInEvidenzaToggled(target.checked);
  }

  onInEvidenzaToggled(value: boolean): void {
    this.inEvidenza = value;

    this.userAnimeService
      .toggleInEvidenza(this.animeId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.inEvidenza = response.inEvidenza;
          this.userAnimeData = response;
          this.toastService.show(
            response.inEvidenza ? 'Aggiunto in evidenza' : "Rimosso dall'evidenza",
            'success',
          );
          this.cdr.markForCheck();
        },
        error: () => {
          this.toastService.show("Errore durante l'aggiornamento dell'evidenza", 'error');
          this.inEvidenza = !value;
          this.cdr.markForCheck();
        },
      });
  }

  onRecommendedAnimeClick(animeId: number): void {
    this.animeService.goToDetails(animeId);
  }

  get showEpisodesTracker(): boolean {
    return this.animeState === 'in visione';
  }

  // Rating visibile solo se completato
  get showRating(): boolean {
    return this.animeState === 'completato';
  }

  get showFavoriteToggle(): boolean {
    return ['in visione', 'completato'].includes(this.animeState) && this.voto >= 8;
  }

  get showInEvidenza(): boolean {
    return ['in visione', 'completato'].includes(this.animeState) || this.episodiVisti >= 5;
  }

  get canFavorite(): boolean {
    return this.voto >= 8;
  }
}
