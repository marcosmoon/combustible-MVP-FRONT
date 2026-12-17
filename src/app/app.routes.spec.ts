import { companyRequiredGuard } from './core/guards/company-required.guard';
import { routes } from './app.routes';

describe('app routes', () => {
  it('protects the company-scoped features with the company guard', () => {
    for (const path of ['vehicles', 'drivers', 'routes', 'locations']) {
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
});
