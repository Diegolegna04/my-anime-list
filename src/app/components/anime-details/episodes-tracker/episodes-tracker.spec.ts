import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EpisodesTracker } from './episodes-tracker';

describe('EpisodesTracker', () => {
  let component: EpisodesTracker;
  let fixture: ComponentFixture<EpisodesTracker>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EpisodesTracker],
    }).compileComponents();

    fixture = TestBed.createComponent(EpisodesTracker);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
