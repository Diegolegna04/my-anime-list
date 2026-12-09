import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { RandomAnimeComponent } from './random-anime.component';

describe('RandomAnimeComponent', () => {
  let component: RandomAnimeComponent;
  let fixture: ComponentFixture<RandomAnimeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RandomAnimeComponent],
      providers: [provideRouter([]), provideHttpClient(withXhr()), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(RandomAnimeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
