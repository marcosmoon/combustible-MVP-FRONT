import { Injectable, computed, inject } from '@angular/core';
import { KEYCLOAK_EVENT_SIGNAL } from 'keycloak-angular';
import Keycloak from 'keycloak-js';

/** Client of the API in Keycloak: owner of the roles. */
export const API_CLIENT_ID = 'combustible-api';
export const ROLE_SUPERADMIN = 'fuel-superadmin';
export const ROLE_DISPATCHER = 'fuel-dispatcher';

/** Who is signed in. Guards and menus only order navigation; the API enforces access. */
@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly keycloak = inject(Keycloak);
  private readonly events = inject(KEYCLOAK_EVENT_SIGNAL);

  readonly roles = computed<readonly string[]>(() => {
    this.events();
    return this.keycloak.tokenParsed?.resource_access?.[API_CLIENT_ID]?.roles ?? [];
  });
  readonly isSuperadmin = computed(() => this.roles().includes(ROLE_SUPERADMIN));
  readonly displayName = computed(() => {
    this.events();
    const token = this.keycloak.tokenParsed;
    const name = token?.['name'] ?? token?.['preferred_username'];
    return typeof name === 'string' ? name : '';
  });

  logout(): Promise<void> {
    return this.keycloak.logout({ redirectUri: window.location.origin });
  }
}
