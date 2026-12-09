import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { registerLocaleData } from '@angular/common';
import localeEsMx from '@angular/common/locales/es-MX';
import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { includeBearerTokenInterceptor } from 'keycloak-angular';
import { provideAuth } from './core/auth/auth.config';
import { companyHeaderInterceptor } from './core/interceptors/company-header.interceptor';
import { routes } from './app.routes';

registerLocaleData(localeEsMx);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideAuth(),
    provideHttpClient(withInterceptors([includeBearerTokenInterceptor, companyHeaderInterceptor])),
    provideRouter(routes),
    { provide: LOCALE_ID, useValue: 'es-MX' },
  ],
};
