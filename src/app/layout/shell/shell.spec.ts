import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ClientsService } from '../../features/clients/clients.service';
import { provideFakeSession } from '../../core/auth/session.testing';
import { Shell } from './shell';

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
    expect(el.querySelectorAll('app-sidebar a').length).toBe(10);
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
});
