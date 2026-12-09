import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { firstValueFrom, isObservable, Observable, of } from 'rxjs';

import { authGuard, guestGuard } from './auth.guard';
import { routes } from './app.routes';
import { AuthService } from './services/auth.service';

function run(guard: CanActivateFn, accessoEffettuato: boolean, url = '/profile') {
  TestBed.configureTestingModule({
    providers: [{ provide: AuthService, useValue: { accessoEffettuato$: of(accessoEffettuato) } }],
  });
  const result = TestBed.runInInjectionContext(() =>
    guard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
  );
  return firstValueFrom(isObservable(result) ? result : (of(result) as Observable<unknown>));
}

const serialize = (value: unknown) => TestBed.inject(Router).serializeUrl(value as UrlTree);

describe('authGuard', () => {
  it("lascia passare chi ha fatto l'accesso", async () => {
    expect(await run(authGuard, true)).toBe(true);
  });

  it("manda al login chi non ha fatto l'accesso, ricordando la pagina chiesta", async () => {
    const result = await run(authGuard, false, '/profile/watched-anime');
    expect(serialize(result)).toBe('/register-login?returnUrl=%2Fprofile%2Fwatched-anime');
  });
});

describe('guestGuard', () => {
  it("lascia passare chi non ha fatto l'accesso", async () => {
    expect(await run(guestGuard, false)).toBe(true);
  });

  it("manda al profilo chi ha già fatto l'accesso", async () => {
    expect(serialize(await run(guestGuard, true))).toBe('/profile');
  });

  it('protegge le pagine di login e di recupero password', () => {
    for (const path of ['register-login', 'forgot-password']) {
      const route = routes.find((r) => r.path === path);
      expect(route?.canActivate, path).toContain(guestGuard);
    }
  });
});
