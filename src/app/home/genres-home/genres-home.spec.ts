import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { GenresHome } from './genres-home';

describe('GenresHome', () => {
  let component: GenresHome;
  let fixture: ComponentFixture<GenresHome>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GenresHome],
      providers: [provideRouter([]), provideHttpClient(withXhr()), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(GenresHome);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
