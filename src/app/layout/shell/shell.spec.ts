import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Component } from '@angular/core';
import { SelectedCompanyService } from '../../core/selected-company/selected-company.service';
import { of } from 'rxjs';
import { ClientsService } from '../../features/clients/clients.service';
import { provideFakeSession } from '../../core/auth/session.testing';
import { Shell } from './shell';

@Component({ template: '' })
class Dummy {}

function mockMatchMedia(matches: boolean): void {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockReturnValue({
      matches,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }),
  );
}

describe('Shell', () => {
  afterEach(() => vi.unstubAllGlobals());

  async function setup(mobile: boolean) {
    mockMatchMedia(mobile);
    TestBed.configureTestingModule({
      imports: [Shell],
      providers: [
        provideRouter([]),
        { provide: ClientsService, useValue: { list: () => of([]) } },
        provideFakeSession(),
      ],
    });
    const fixture = TestBed.createComponent(Shell);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    return {
      fixture,
      el,
      menu: el.querySelector('.header__menu') as HTMLButtonElement,
      sidebar: el.querySelector('app-sidebar') as HTMLElement,
    };
  }

  it('renders header and sidebar links', async () => {
    const { el } = await setup(false);
    expect(el.textContent).toContain('Combustibles');
    expect(el.querySelectorAll('app-sidebar a').length).toBe(8);
  });

  it('keeps the sidebar reachable on desktop', async () => {
    const { sidebar } = await setup(false);
    expect(sidebar.hasAttribute('inert')).toBe(false);
  });

  it('makes the closed sidebar inert on mobile and opens it with focus on the first link', async () => {
    const { fixture, el, menu, sidebar } = await setup(true);
    expect(sidebar.hasAttribute('inert')).toBe(true);

    menu.click();
    await fixture.whenStable();

    expect(menu.getAttribute('aria-expanded')).toBe('true');
    expect(sidebar.hasAttribute('inert')).toBe(false);
    expect(document.activeElement).toBe(el.querySelector('app-sidebar a'));
  });

  it('closes with Escape and returns focus to the menu button', async () => {
    const { fixture, menu, sidebar } = await setup(true);
    // The test DOM does not evaluate the media query that shows the button on mobile.
    menu.style.display = 'inline-block';
    menu.click();
    await fixture.whenStable();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await fixture.whenStable();

    expect(sidebar.hasAttribute('inert')).toBe(true);
    expect(menu.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(menu);
  });

  it('closes when the backdrop is clicked', async () => {
    const { fixture, el, menu, sidebar } = await setup(true);
    menu.click();
    await fixture.whenStable();

    (el.querySelector('.shell__backdrop') as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(sidebar.hasAttribute('inert')).toBe(true);
    expect(el.querySelector('.shell__backdrop')).toBeNull();
  });

  describe('company scope', () => {
    async function setupRoutes(url: string) {
      mockMatchMedia(false);
      TestBed.configureTestingModule({
        imports: [Shell],
        providers: [
          provideRouter([
            { path: 'drivers', component: Dummy },
            { path: 'drivers/:id', component: Dummy },
            { path: 'company-required', component: Dummy },
            { path: 'fuel-loads', component: Dummy },
            { path: 'fuel-loads/new', component: Dummy },
            { path: 'reports/spend', component: Dummy },
            { path: 'external-sources', component: Dummy },
          ]),
          { provide: ClientsService, useValue: { list: () => of([]) } },
          provideFakeSession(),
        ],
      });
      const company = TestBed.inject(SelectedCompanyService);
      company.select('c1', 'PEPSI');
      const router = TestBed.inject(Router);
      const fixture = TestBed.createComponent(Shell);
      await router.navigateByUrl(url);
      await fixture.whenStable();
      return { fixture, company, router };
    }

    it('goes to the notice when leaving the company on a client screen', async () => {
      const { fixture, company, router } = await setupRoutes('/drivers/abc');
      company.clear();
      await fixture.whenStable();
      expect(router.url).toBe('/company-required');
    });

    it('returns to the section list when switching company', async () => {
      const { fixture, company, router } = await setupRoutes('/drivers/abc');
      company.select('c2', 'OXXO');
      await fixture.whenStable();
      expect(router.url).toBe('/drivers');
    });

    it('drops a half captured load when switching company', async () => {
      const { fixture, company, router } = await setupRoutes('/fuel-loads/new');
      company.select('c2', 'OXXO');
      await fixture.whenStable();
      expect(router.url).toBe('/fuel-loads');
    });

    it('keeps the spend report when switching company', async () => {
      const { fixture, company, router } = await setupRoutes('/reports/spend');
      company.select('c2', 'OXXO');
      await fixture.whenStable();
      expect(router.url).toBe('/reports/spend');
    });

    it('tints the shell while operating as a client', async () => {
      const { fixture, company } = await setupRoutes('/drivers');
      const shell = (fixture.nativeElement as HTMLElement).querySelector('.shell');
      expect(shell?.classList.contains('shell--client')).toBe(true);
      company.clear();
      fixture.detectChanges();
      expect(shell?.classList.contains('shell--client')).toBe(false);
    });

    it('does not move on global screens', async () => {
      const { fixture, company, router } = await setupRoutes('/external-sources');
      company.clear();
      await fixture.whenStable();
      expect(router.url).toBe('/external-sources');
    });
  });
});
