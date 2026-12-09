import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TopAnime } from './top-anime';

describe('TopAnime', () => {
  let component: TopAnime;
  let fixture: ComponentFixture<TopAnime>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TopAnime],
    }).compileComponents();

    fixture = TestBed.createComponent(TopAnime);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
