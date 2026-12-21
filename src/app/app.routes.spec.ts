import { superadminGuard } from './core/auth/superadmin.guard';
import { companyRequiredGuard } from './core/guards/company-required.guard';
import { panelGuard } from './core/guards/panel.guard';
import { routes } from './app.routes';

describe('app routes', () => {
  it('protects the company-scoped features with the company guard', () => {
    for (const path of ['vehicles', 'drivers', 'routes', 'locations', 'alerts', 'fuel-loads']) {
      const route = routes.find((r) => r.path === path);
      expect(route?.canActivate, path).toEqual([companyRequiredGuard]);
    }
  });

  it('lazy loads the routes catalog', async () => {
    const route = routes.find((r) => r.path === 'routes');
    const children = await (route?.loadChildren as () => Promise<unknown[]>)();
    expect(children.length).toBe(3);
  });

  it('lazy loads the locations catalog', async () => {
    const route = routes.find((r) => r.path === 'locations');
    const children = await (route?.loadChildren as () => Promise<unknown[]>)();
    expect(children.length).toBe(3);
  });

  it('serves the panel at the root behind the panel guard', async () => {
    const route = routes.find((r) => r.path === '' && r.pathMatch === 'full');
    expect(route?.canActivate).toEqual([panelGuard]);
    const children = await (route?.loadChildren as () => Promise<unknown[]>)();
    expect(children.length).toBe(1);
  });

  it('lazy loads the alerts', async () => {
    const route = routes.find((r) => r.path === 'alerts');
    const children = await (route?.loadChildren as () => Promise<unknown[]>)();
    expect(children.length).toBe(1);
  });

  it('serves the change log to superadmins only, without needing a company', async () => {
    const route = routes.find((r) => r.path === 'audit-log');
    expect(route?.canActivate).toEqual([superadminGuard]);
    const children = await (route?.loadChildren as () => Promise<unknown[]>)();
    expect(children.length).toBe(1);
  });
});
