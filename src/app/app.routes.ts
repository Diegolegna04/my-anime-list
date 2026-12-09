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
import { Home } from './home/home';
import { authGuard, guestGuard } from './auth.guard';
import {
  clearPosterTransition,
  landPosterFlight,
  preparePosterReturn,
  restoreCardPosition,
  stopCardAnchor,
} from './services/shared/poster-transition';
import { hypePageTransition } from './services/shared/hype/page-fx';

// Solo la home è nel bundle iniziale: le altre pagine sono chunk separati,
// scaricati in background subito dopo l'avvio (PreloadAllModules).
export const routes: Routes = [
  { path: '', component: Home }, // Home
  {
    path: 'anime/:id', // Dettagli Anime
    loadComponent: () =>
      import('./components/anime-details/anime-details').then((m) => m.AnimeDetails),
  },
  {
    path: 'search', // Ricerca Anime
    loadComponent: () =>
      import('./components/anime-search/anime-search').then((m) => m.AnimeSearch),
  },
  {
    path: 'genres', // Lista Generi
    loadComponent: () => import('./genres/genres').then((m) => m.Genres),
  },
  {
    path: 'genres/anime-by-genre/:id',
    loadComponent: () =>
      import('./components/anime-by-genre/anime-by-genre').then((m) => m.AnimeByGenre),
  },
  {
    path: 'register-login',
    loadComponent: () => import('./login-register/login-register').then((m) => m.LoginRegister),
    canActivate: [guestGuard],
  },
  {
    path: 'verify-email',
    loadComponent: () => import('./verify-email/verify-email').then((m) => m.VerifyEmail),
  },
  {
    path: 'forgot-password',
    loadComponent: () => import('./forgot-password/forgot-password').then((m) => m.ForgotPassword),
    canActivate: [guestGuard],
  },
  {
    path: 'reset-password',
    loadComponent: () => import('./reset-password/reset-password').then((m) => m.ResetPassword),
  },
  {
    path: 'profile',
    loadComponent: () => import('./profile/profile').then((m) => m.Profile),
    canActivate: [authGuard],
  },
  {
    path: 'profile/watched-anime',
    loadComponent: () =>
      import('./components/watched-anime/watched-anime').then((m) => m.WatchedAnime),
    canActivate: [authGuard],
  },
  {
    path: 'profile/watched-anime/favourites',
    loadComponent: () =>
      import('./components/favorite-anime/favorite-anime').then((m) => m.FavoriteAnime),
    canActivate: [authGuard],
  },
  // Lista di un amico in sola lettura: stessa pagina della libreria, dati dell'amico
  {
    path: 'profile/friends/:username',
    loadComponent: () =>
      import('./components/watched-anime/watched-anime').then((m) => m.WatchedAnime),
    canActivate: [authGuard],
  },
  {
    path: 'seasonal/:season',
    loadComponent: () =>
      import('./components/seasonal-anime-page/seasonal-anime-page').then(
        (m) => m.SeasonalAnimePage,
      ),
  },
  {
    path: '**',
    loadComponent: () => import('./not-found/not-found').then((m) => m.NotFound),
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
    // Branch animazioni: tendina diagonale tra le pagine
    hypePageTransition(transition);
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
