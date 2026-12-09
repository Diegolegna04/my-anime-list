import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StarRating } from './star-rating';

describe('StarRating', () => {
  let component: StarRating;
  let fixture: ComponentFixture<StarRating>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StarRating],
    }).compileComponents();

    fixture = TestBed.createComponent(StarRating);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  const tabbable = () =>
    Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>)
      .map((b, i) => (b.tabIndex === 0 ? i + 1 : null))
      .filter((n) => n !== null);

  it('nel giro del Tab entra una sola stella: la votata, o la prima', () => {
    fixture.componentRef.setInput('rating', 0);
    fixture.detectChanges();
    expect(tabbable()).toEqual([1]);

    fixture.componentRef.setInput('rating', 7);
    fixture.detectChanges();
    expect(tabbable()).toEqual([7]);
  });

  it('con le frecce il focus segue la stella scelta', () => {
    fixture.componentRef.setInput('rating', 3);
    fixture.detectChanges();
    const buttons = fixture.nativeElement.querySelectorAll('button');
    buttons[2].focus();
    buttons[2].dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }),
    );
    expect(document.activeElement).toBe(buttons[3]);
  });
});
