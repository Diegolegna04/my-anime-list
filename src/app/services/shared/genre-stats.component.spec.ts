import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { GenreStatsComponent } from './genre-stats.component';
import { GenreStats } from '../userAnimeService.service';

describe('GenreStatsComponent', () => {
  let fixture: ComponentFixture<GenreStatsComponent>;
  let el: HTMLElement;

  const stats: GenreStats = {
    counted: 10,
    missing: 0,
    genres: [
      { malId: 1, name: 'Action', count: 7, percent: 70, avgRating: 8.5 },
      { malId: 8, name: 'Drama', count: 5, percent: 50, avgRating: null },
      { malId: null, name: 'Nuovo', count: 4, percent: 40, avgRating: 7 },
      { malId: 4, name: 'Comedy', count: 3, percent: 30, avgRating: 6 },
      { malId: 22, name: 'Romance', count: 2, percent: 20, avgRating: 9 },
      { malId: 10, name: 'Fantasy', count: 1, percent: 10, avgRating: 5 },
    ],
  };

  function render(state: 'loading' | 'error' | 'ready', value: GenreStats | null = null): void {
    fixture.componentRef.setInput('state', state);
    fixture.componentRef.setInput('stats', value);
    fixture.detectChanges();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [GenreStatsComponent],
      providers: [provideRouter([])],
    });
    fixture = TestBed.createComponent(GenreStatsComponent);
    el = fixture.nativeElement;
  });

  it('mostra i primi 5 generi nell’ordine del backend', () => {
    render('ready', stats);

    const names = Array.from(el.querySelectorAll('.genre-name')).map((n) => n.textContent?.trim());
    expect(names).toEqual(['Action', 'Drama', 'Nuovo', 'Comedy', 'Romance']);
  });

  it('collega il genere alla sua pagina solo se ha un id MyAnimeList', () => {
    render('ready', stats);

    const links = Array.from(el.querySelectorAll<HTMLAnchorElement>('a.genre-name'));
    expect(links.length).toBe(4);
    expect(links[0].getAttribute('href')).toBe('/genres/anime-by-genre/1?name=Action');
    expect(el.querySelectorAll('span.genre-name').length).toBe(1);
  });

  it('mostra conteggio, percentuale e voto medio solo se c’è', () => {
    render('ready', stats);

    const rows = el.querySelectorAll('.genre-row');
    expect(rows[0].textContent).toContain('7 anime');
    expect(rows[0].textContent).toContain('70%');
    expect(rows[0].textContent).toContain('8.5');
    expect(rows[1].querySelector('.genre-rating')).toBeNull();
    expect(rows[0].querySelector<HTMLElement>('.genre-bar-fill')?.style.width).toBe('70%');
  });

  it('senza anime contati mostra lo stato vuoto', () => {
    render('ready', { counted: 0, missing: 0, genres: [] });

    expect(el.querySelector('.genre-list')).toBeNull();
    expect(el.textContent).toContain('Aggiungi anime alla tua lista');
  });

  it('segnala gli anime senza dati', () => {
    render('ready', { ...stats, missing: 3 });

    expect(el.querySelector('.genre-stats-note')?.textContent).toContain('3 anime');
  });

  it('durante il caricamento mostra uno stato accessibile', () => {
    render('loading');

    expect(el.querySelector('[role="status"]')).not.toBeNull();
    expect(el.querySelector('.genre-list')).toBeNull();
  });

  it('in caso di errore lo dice', () => {
    render('error');

    expect(el.textContent).toContain('Non è stato possibile calcolare i generi');
  });

  it('usa il testo vuoto passato dal genitore', () => {
    fixture.componentRef.setInput('emptyText', 'Il tuo amico non ha ancora anime in lista.');
    render('ready', { counted: 0, missing: 0, genres: [] });

    expect(el.textContent).toContain('Il tuo amico non ha ancora anime in lista.');
  });
});
