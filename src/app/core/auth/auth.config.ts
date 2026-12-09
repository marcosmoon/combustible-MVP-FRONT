import { EnvironmentProviders, Provider } from '@angular/core';
import {
  AutoRefreshTokenService,
  INCLUDE_BEARER_TOKEN_INTERCEPTOR_CONFIG,
  IncludeBearerTokenCondition,
  UserActivityService,
  createInterceptorCondition,
  provideKeycloak,
  withAutoRefreshToken,
} from 'keycloak-angular';

/** Development Keycloak (`keycloak/realm-combustible.json`). */
export const KEYCLOAK_CONFIG = {
  url: 'http://localhost:8080',
  realm: 'combustible',
  clientId: 'combustible-web',
} as const;

const SESSION_TIMEOUT_MS = 30 * 60_000;

/** The token is sent only to our API, never to third parties. */
const apiCondition = createInterceptorCondition<IncludeBearerTokenCondition>({
  urlPattern: /^\/api\//i,
});

export function provideAuth(): (Provider | EnvironmentProviders)[] {
  return [
    provideKeycloak({
      config: KEYCLOAK_CONFIG,
      initOptions: { onLoad: 'login-required', pkceMethod: 'S256', checkLoginIframe: false },
      features: [
        withAutoRefreshToken({ onInactivityTimeout: 'logout', sessionTimeout: SESSION_TIMEOUT_MS }),
      ],
      providers: [AutoRefreshTokenService, UserActivityService],
    }),
    { provide: INCLUDE_BEARER_TOKEN_INTERCEPTOR_CONFIG, useValue: [apiCondition] },
  ];
}
