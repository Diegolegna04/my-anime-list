import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { of } from 'rxjs';

import { WatchedAnimeComponent } from './watched-anime.component';

function summary(id: number, title: string) {
  return { mal_id: id, title, episodes: 12, images: { jpg: { large_image_url: `${id}.jpg` } } };
}

describe('WatchedAnimeComponent', () => {
  let fixture: ComponentFixture<WatchedAnimeComponent>;
  let component: WatchedAnimeComponent;
  let http: HttpTestingController;

  /** routeParams vuoto = la propria libreria; { username } = la lista di un amico */
  async function setup(routeParams: Record<string, string> = {}) {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [WatchedAnimeComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        // Pagina aperta dal profilo con il filtro già scelto
        {
          provide: ActivatedRoute,
          useValue: {
            queryParams: of({ filter: 'in visione' }),
            paramMap: of(convertToParamMap(routeParams)),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(WatchedAnimeComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  }

  afterEach(() => http.verify());

  it('aperta col filtro mostra subito gli anime di quello stato, senza aspettare gli altri', async () => {
    await setup();
    http.expectOne('/api/user-anime/library').flush([
      { animeId: 1, status: 'watching', episodesWatched: 3, anime: summary(1, 'Beta') },
      { animeId: 2, status: 'completed', episodesWatched: 12, anime: summary(2, 'Gamma') },
      { animeId: 3, status: 'watching', episodesWatched: 1, anime: summary(3, 'Alfa') },
      // Senza riassunto: i dettagli si chiedono a parte, la pagina non li aspetta
      { animeId: 4, status: 'watching', episodesWatched: 0, anime: null },
    ]);

    expect(component.isLoading).toBe(false);
    expect(component.filteredAnime.map((a) => a.details.data.title)).toEqual(['Alfa', 'Beta']);
    expect(component.pendingDetails).toBe(1);

    http.expectOne('/api/anime-proxy/anime/4').flush({ data: summary(4, 'Delta') });
    expect(component.filteredAnime.map((a) => a.details.data.title)).toEqual([
      'Alfa',
      'Beta',
      'Delta',
    ]);
    expect(component.pendingDetails).toBe(0);
  });

  it('se il backend non ha /library ripiega sulle liste per stato', async () => {
    await setup();
    http.expectOne('/api/user-anime/library').flush({}, { status: 404, statusText: 'Not Found' });

    for (const status of ['completed', 'watching', 'plan_to_watch', 'on_hold', 'dropped']) {
      http
        .expectOne(`/api/user-anime/status/${status}`)
        .flush(status === 'watching' ? [{ animeId: 7, episodesWatched: 2 }] : []);
    }

    expect(component.isLoading).toBe(false);
    http.expectOne('/api/anime-proxy/anime/7').flush({ data: summary(7, 'Solo') });
    expect(component.filteredAnime.map((a) => a.details.data.title)).toEqual(['Solo']);
  });

  it('sulla rotta di un amico mostra la sua lista e le sue statistiche', async () => {
    await setup({ username: 'Sara' });
    expect(component.isFriendView).toBe(true);

    http.expectOne('/api/friends/Sara/stats').flush({
      watchedCount: 4,
      watchingCount: 1,
      planToWatchCount: 2,
      droppedCount: 0,
      onHoldCount: 0,
      favoritesCount: 1,
    });
    http.expectOne('/api/friends/Sara/library').flush([
      { animeId: 1, status: 'watching', episodesWatched: 3, anime: summary(1, 'Beta') },
      // Riassunto non recuperato dal backend: i dettagli si chiedono a parte, come per la propria lista
      { animeId: 2, status: 'watching', episodesWatched: 1, anime: null },
    ]);
    http.expectOne('/api/friends/Sara/genre-stats').flush({
      counted: 2,
      missing: 0,
      genres: [{ malId: 1, name: 'Action', count: 2, percent: 100, avgRating: null }],
    });
    expect(component.pendingDetails).toBe(1);
    http.expectOne('/api/anime-proxy/anime/2').flush({ data: summary(2, 'Alfa') });

    expect(component.pendingDetails).toBe(0);
    expect(component.friendStats?.watchedCount).toBe(4);
    expect(component.filteredAnime.map((a) => a.details.data.title)).toEqual(['Alfa', 'Beta']);
    expect(fixture.nativeElement.querySelector('.page-hero-title').textContent).toContain(
      'La lista di Sara',
    );
    expect(component.friendGenreStatsState).toBe('ready');
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('app-genre-stats .genre-stats-title').textContent,
    ).toContain('I generi preferiti di Sara');
    expect(
      fixture.nativeElement.querySelector('app-genre-stats .genre-name').textContent,
    ).toContain('Action');
  });

  it('se non è tra gli amici lo dice, senza ripiegare sulla propria libreria', async () => {
    await setup({ username: 'Luca' });

    http
      .expectOne('/api/friends/Luca/stats')
      .flush({ error: 'Non risulta tra i tuoi amici' }, { status: 404, statusText: 'Not Found' });
    http
      .expectOne('/api/friends/Luca/library')
      .flush({ error: 'Non risulta tra i tuoi amici' }, { status: 404, statusText: 'Not Found' });
    http
      .expectOne('/api/friends/Luca/genre-stats')
      .flush({ error: 'Non risulta tra i tuoi amici' }, { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();

    expect(component.friendNotFound).toBe(true);
    expect(component.isLoading).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('Luca non risulta tra i tuoi amici');
  });
  const STATUSES = ['completed', 'watching', 'plan_to_watch', 'on_hold', 'dropped'];
  const down = { status: 503, statusText: 'Service Unavailable' };

  it('se la lista non arriva lo dice, invece di mostrarla vuota, e "Riprova" la richiede', async () => {
    await setup();
    http.expectOne('/api/user-anime/library').flush({}, down);
    for (const status of STATUSES)
      http.expectOne(`/api/user-anime/status/${status}`).flush({}, down);
    fixture.detectChanges();

    expect(component.loadError).toBe(true);
    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Non riusciamo a caricare la tua lista');
    expect(text).not.toContain('Inizia ad aggiungere anime');

    const retry = [...fixture.nativeElement.querySelectorAll('button')].find((b: HTMLElement) =>
      b.textContent?.includes('Riprova'),
    ) as HTMLButtonElement;
    retry.click();
    http.expectOne('/api/user-anime/library').flush([]);
    fixture.detectChanges();

    expect(component.loadError).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('Inizia ad aggiungere anime');
  });

  it('se arriva solo una parte degli stati mostra quelli e avvisa che la lista è incompleta', async () => {
    await setup();
    http.expectOne('/api/user-anime/library').flush({}, down);
    for (const status of STATUSES) {
      const req = http.expectOne(`/api/user-anime/status/${status}`);
      if (status === 'watching') req.flush([{ animeId: 7, episodesWatched: 2 }]);
      else req.flush({}, down);
    }
    http.expectOne('/api/anime-proxy/anime/7').flush({ data: summary(7, 'Solo') });
    fixture.detectChanges();

    expect(component.loadError).toBe(false);
    expect(component.partialError).toBe(true);
    expect(component.filteredAnime.length).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('Una parte della tua lista non è arrivata');
  });
});
