import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RecommendedAnimeSidebar } from './recommended-anime-sidebar';

describe('RecommendedAnimeSidebar', () => {
  let component: RecommendedAnimeSidebar;
  let fixture: ComponentFixture<RecommendedAnimeSidebar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecommendedAnimeSidebar],
    }).compileComponents();

    fixture = TestBed.createComponent(RecommendedAnimeSidebar);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
