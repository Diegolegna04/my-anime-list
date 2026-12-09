import { provideZoneChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { App } from './app/app';
import { appRouterProviders } from './app/app.routes';

bootstrapApplication(App, {
  providers: [provideZoneChangeDetection(), provideHttpClient(withFetch()), appRouterProviders],
}).catch((err) => console.error(err));
