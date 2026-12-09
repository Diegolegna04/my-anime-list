import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NewsList } from './news-list';

describe('NewsList', () => {
  let component: NewsList;
  let fixture: ComponentFixture<NewsList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NewsList],
    }).compileComponents();

    fixture = TestBed.createComponent(NewsList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('durante il caricamento non dice che le news non ci sono', () => {
    fixture.componentRef.setInput('status', 'loading');
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Cerco le news...');
    expect(text).not.toContain('Nessuna news disponibile');
  });

  it('con il servizio giù lo dice e permette di riprovare', () => {
    const retry = vi.fn().mockName('retry');
    component.retry.subscribe(retry);
    fixture.componentRef.setInput('status', 'error');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'MyAnimeList, che in questo momento non risponde',
    );
    (fixture.nativeElement.querySelector('.state-error button') as HTMLButtonElement).click();
    expect(retry).toHaveBeenCalled();
  });
});
