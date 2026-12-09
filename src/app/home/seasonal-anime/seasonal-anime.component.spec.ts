import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { SeasonalAnimeComponent } from './seasonal-anime.component';

describe('SeasonalAnimeComponent', () => {
  let component: SeasonalAnimeComponent;
  let fixture: ComponentFixture<SeasonalAnimeComponent>;
  const el = () => fixture.nativeElement as HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SeasonalAnimeComponent],
      providers: [provideRouter([]), provideHttpClient(withXhr()), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(SeasonalAnimeComponent);
    component = fixture.componentInstance;
  });

  it('mentre la stagione carica mostra i segnaposto e le frecce sono spente', () => {
    fixture.componentRef.setInput('status', 'loading');
    component.canScrollPrev = true;
    fixture.detectChanges();

    expect(el().querySelectorAll('.seasonal-skeleton').length).toBe(7);
    expect(el().querySelector<HTMLButtonElement>('.next-arrow')?.disabled).toBe(true);
    expect(el().querySelector<HTMLButtonElement>('.prev-arrow')?.disabled).toBe(true);
  });

  it('se la stagione non arriva lo dice e "Riprova" avvisa la home', () => {
    const retry = vi.fn();
    component.retry.subscribe(retry);
    fixture.componentRef.setInput('status', 'error');
    fixture.detectChanges();

    expect(el().textContent).toContain('La stagione non è arrivata');
    expect(el().querySelector('.seasonal-anime-container')).toBeNull();

    el().querySelector<HTMLButtonElement>('.seasonal-error .btn')?.click();
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('con la stagione arrivata mostra le card, senza segnaposto', () => {
    fixture.componentRef.setInput('status', 'ready');
    fixture.componentRef.setInput('seasonalAnimeList', [
      { mal_id: 1, title: 'Uno', images: { jpg: { image_url: '1.jpg' } } },
    ]);
    fixture.detectChanges();

    expect(el().querySelectorAll('.seasonal-skeleton').length).toBe(0);
    expect(el().querySelectorAll('a.seasonal-anime-card').length).toBe(1);
  });
});
