import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AnimeStateManager } from './anime-state-manager';

describe('AnimeStateManager', () => {
  let component: AnimeStateManager;
  let fixture: ComponentFixture<AnimeStateManager>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AnimeStateManager],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(AnimeStateManager);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('lo stato già scelto resta nel Tab (aria-disabled) e cliccarlo non emette', () => {
    fixture.componentRef.setInput('loggedIn', true);
    fixture.componentRef.setInput('currentState', 'in visione');
    fixture.detectChanges();
    const emit = vi.spyOn(component.stateChanged, 'emit');

    const active = fixture.nativeElement.querySelector(
      'button[aria-pressed="true"]',
    ) as HTMLButtonElement;
    expect(active.disabled).toBe(false);
    expect(active.getAttribute('aria-disabled')).toBe('true');

    active.click();
    expect(emit).not.toHaveBeenCalled();
  });

  it('da sloggati i pulsanti sono spenti del tutto', () => {
    fixture.componentRef.setInput('loggedIn', false);
    fixture.detectChanges();
    const buttons = fixture.nativeElement.querySelectorAll(
      'button',
    ) as NodeListOf<HTMLButtonElement>;
    expect(Array.from(buttons).every((b) => b.disabled)).toBe(true);
  });
});
