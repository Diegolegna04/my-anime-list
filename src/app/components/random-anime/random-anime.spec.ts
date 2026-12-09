import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { RandomAnime } from './random-anime';

describe('RandomAnime', () => {
  let component: RandomAnime;
  let fixture: ComponentFixture<RandomAnime>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RandomAnime],
      providers: [provideRouter([]), provideHttpClient(withXhr()), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(RandomAnime);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
