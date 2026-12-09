import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { of } from 'rxjs';

import { SeasonalAnimePageComponent } from './seasonal-anime-page.component';

const BASE = '/api/anime-proxy/seasons';
const down = { status: 503, statusText: 'Service Unavailable' };

function anime(id: number) {
  return {
    mal_id: id,
    title: `Anime ${id}`,
    score: 8,
    images: { jpg: { image_url: `${id}.jpg` } },
  };
}

describe('SeasonalAnimePageComponent', () => {
  let component: SeasonalAnimePageComponent;
  let fixture: ComponentFixture<SeasonalAnimePageComponent>;
  let http: HttpTestingController;
  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';
  const button = (label: string) =>
    [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')].find((b) =>
      b.textContent?.includes(label),
    ) as HTMLButtonElement;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [SeasonalAnimePageComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        // Stagione passata: si va diritti su anno/stagione, niente seasons/now
        { provide: ActivatedRoute, useValue: { params: of({ season: 'spring-2024' }) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SeasonalAnimePageComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    // La stagione dopo serve solo alla freccia "successiva"
    http.expectOne(`${BASE}/2024/summer?page=1`).flush({ data: [] });
  });

  afterEach(() => http.verify());

  it('se la stagione non arriva lo dice, invece di "nessun anime", e "Riprova" la richiede', () => {
    http.expectOne(`${BASE}/2024/spring?page=1`).flush({}, down);
    fixture.detectChanges();

    expect(component.loadError).toBe(true);
    expect(text()).toContain('Non riusciamo a caricare la stagione');
    expect(text()).not.toContain('Nessun anime trovato');

    button('Riprova').click();
    http
      .expectOne(`${BASE}/2024/spring?page=1`)
      .flush({ data: [anime(1)], pagination: { has_next_page: false } });
    fixture.detectChanges();

    expect(component.loadError).toBe(false);
    expect(component.seasonalAnimeList.length).toBe(1);
  });

  it('se "Carica altri" fallisce tiene gli anime già mostrati e riprova la stessa pagina', () => {
    http
      .expectOne(`${BASE}/2024/spring?page=1`)
      .flush({ data: [anime(1), anime(2)], pagination: { has_next_page: true } });
    fixture.detectChanges();

    button('Carica altri anime').click();
    http.expectOne(`${BASE}/2024/spring?page=2`).flush({}, down);
    fixture.detectChanges();

    expect(component.seasonalAnimeList.length).toBe(2);
    expect(text()).toContain('Gli altri anime non sono arrivati');

    button('Riprova').click();
    http
      .expectOne(`${BASE}/2024/spring?page=2`)
      .flush({ data: [anime(3)], pagination: { has_next_page: false } });
    fixture.detectChanges();

    expect(component.seasonalAnimeList.map((a) => a.mal_id)).toEqual([1, 2, 3]);
    expect(component.loadError).toBe(false);
  });
});
