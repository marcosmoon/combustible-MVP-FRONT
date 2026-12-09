import { Provider, computed, signal } from '@angular/core';
import { SessionService } from './session.service';

/** Test double for the signed-in user, so specs do not need Keycloak. */
export function provideFakeSession(
  options: { superadmin?: boolean; name?: string } = {},
): Provider {
  const isSuperadmin = signal(options.superadmin ?? true);
  const fake: Pick<SessionService, 'roles' | 'isSuperadmin' | 'displayName' | 'logout'> = {
    roles: computed(() => (isSuperadmin() ? ['fuel-superadmin'] : ['fuel-dispatcher'])),
    isSuperadmin,
    displayName: signal(options.name ?? 'Super Admin'),
    logout: () => Promise.resolve(),
  };
  return { provide: SessionService, useValue: fake };
}
