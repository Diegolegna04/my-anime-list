import { inject } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  PreloadAllModules,
  provideRouter,
  Routes,
  Router,
  ViewTransitionInfo,
  withInMemoryScrolling,
  withPreloading,
  withViewTransitions,
} from '@angular/router';
import { HomeComponent } from './home/home.component';
import { authGuard, guestGuard } from './auth.guard';
import {
  clearPosterTransition,
  landPosterFlight,
  preparePosterReturn,
  restoreCardPosition,
  stopCardAnchor,
} from './services/shared/poster-transition';

// Solo la home è nel bundle iniziale: le altre pagine sono chunk separati,
// scaricati in background subito dopo l'avvio (PreloadAllModules).
export const routes: Routes = [
  { path: '', component: HomeComponent }, // Home
  {
    path: 'anime/:id', // Dettagli Anime
    loadComponent: () =>
      import('./components/anime-details/anime-details.component').then(
        (m) => m.AnimeDetailsComponent,
      ),
  },
  {
    path: 'search', // Ricerca Anime
    loadComponent: () =>
      import('./components/anime-search/anime-search.component').then(
        (m) => m.AnimeSearchComponent,
      ),
  },
  {
    path: 'genres', // Lista Generi
    loadComponent: () => import('./genres/genres.component').then((m) => m.GenresComponent),
  },
  {
    path: 'genres/anime-by-genre/:id',
    loadComponent: () =>
      import('./components/anime-by-genre/anime-by-genre.component').then(
        (m) => m.AnimeByGenreComponent,
      ),
  },
  {
    path: 'register-login',
    loadComponent: () =>
      import('./login-register/login-register.component').then((m) => m.LoginRegisterComponent),
    canActivate: [guestGuard],
  },
  {
    path: 'verify-email',
    loadComponent: () =>
      import('./verify-email/verify-email.component').then((m) => m.VerifyEmailComponent),
  },
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./forgot-password/forgot-password.component').then((m) => m.ForgotPasswordComponent),
    canActivate: [guestGuard],
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('./reset-password/reset-password.component').then((m) => m.ResetPasswordComponent),
  },
  {
    path: 'profile',
    loadComponent: () => import('./profile/profile.component').then((m) => m.ProfileComponent),
    canActivate: [authGuard],
  },
  {
    path: 'profile/watched-anime',
    loadComponent: () =>
      import('./components/watched-anime/watched-anime.component').then(
        (m) => m.WatchedAnimeComponent,
      ),
    canActivate: [authGuard],
  },
  {
    path: 'profile/watched-anime/favourites',
    loadComponent: () =>
      import('./components/favorite-anime/favorite-anime.component').then(
        (m) => m.FavoriteAnimeComponent,
      ),
    canActivate: [authGuard],
  },
  // Lista di un amico in sola lettura: stessa pagina della libreria, dati dell'amico
  {
    path: 'profile/friends/:username',
    loadComponent: () =>
      import('./components/watched-anime/watched-anime.component').then(
        (m) => m.WatchedAnimeComponent,
      ),
    canActivate: [authGuard],
  },
  {
    path: 'seasonal/:season',
    loadComponent: () =>
      import('./components/seasonal-anime-page/seasonal-anime-page.component').then(
        (m) => m.SeasonalAnimePageComponent,
      ),
  },
  {
    path: '**',
    loadComponent: () => import('./not-found/not-found.component').then((m) => m.NotFoundComponent),
  },
];

export const appRouterProviders = [
  provideRouter(
    routes,
    // Ogni nuova pagina parte dall'alto; con "indietro" si ritrova il punto in cui si era
    withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
    withPreloading(PreloadAllModules),
    // Dissolvenza tra le pagine e poster che vola dalla card alla scheda
    // (stili in styles.css). Senza supporto nel browser si naviga come prima.
    withViewTransitions({ skipInitialTransition: true, onViewTransitionCreated }),
  ),
];

/** Percorso della rotta senza query string, per esempio "anime/21" */
function routePath(snapshot: ActivatedRouteSnapshot): string {
  const parts: string[] = [];
  for (let s: ActivatedRouteSnapshot | null = snapshot; s; s = s.firstChild) {
    parts.push(...s.url.map((segment) => segment.path));
  }
  return parts.join('/');
}

/** Id dell'anime se il percorso è una scheda ("anime/21" -> 21) */
function animeIdOf(path: string): number | null {
  const match = /^anime\/(\d+)$/.exec(path);
  return match ? Number(match[1]) : null;
}

function onViewTransitionCreated({ transition, from, to }: ViewTransitionInfo): void {
  // Se cambia solo la query (una nuova ricerca, un filtro) la pagina resta la stessa:
  // niente dissolvenza, il contenuto si aggiorna da sé
  stopCardAnchor();
  const fromPath = routePath(from);
  const toPath = routePath(to);
  if (fromPath === toPath) {
    transition.skipTransition();
  } else {
    // Card cliccata: il poster atterra sulla scheda anche se questa è già pronta
    landPosterFlight(transition, animeIdOf(toPath));
    // Lasciando una scheda il poster torna nella sua card, se la pagina nuova la mostra
    const fromAnime = animeIdOf(fromPath);
    if (fromAnime) {
      // Con "indietro" la lista torna con la card cliccata al suo posto
      if (inject(Router).currentNavigation()?.trigger === 'popstate') {
        restoreCardPosition(transition, fromAnime);
      }
      preparePosterReturn(transition, fromAnime);
    }
  }
  // Il nome "poster" deve restare su un solo elemento: via appena finisce
  transition.finished.finally(clearPosterTransition);
}
