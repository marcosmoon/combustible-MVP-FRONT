import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ClientsService } from '../../features/clients/clients.service';
import { provideFakeSession } from '../../core/auth/session.testing';
import { Header } from './header';

describe('Header', () => {
  function setup(superadmin = true) {
    TestBed.configureTestingModule({
      imports: [Header],
      providers: [
        { provide: ClientsService, useValue: { list: () => of([]) } },
        provideFakeSession({ superadmin, name: 'Ana López' }),
      ],
    });
    const fixture = TestBed.createComponent(Header);
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, el, button: () => el.querySelector('button') as HTMLButtonElement };
  }

  it('renders the app name and subtitle', async () => {
    const { fixture, el } = setup();
    await fixture.whenStable();
    expect(el.textContent).toContain('Combustibles');
    expect(el.textContent).toContain('Control de cargas');
  });

  it('emits menuToggle when the menu button is clicked', async () => {
    const { fixture, button } = setup();
    await fixture.whenStable();
    let emitted = 0;
    fixture.componentInstance.menuToggle.subscribe(() => emitted++);
    button().click();
    expect(emitted).toBe(1);
  });

  it('reflects menuOpen in aria-expanded', async () => {
    const { fixture, button } = setup();
    await fixture.whenStable();
    expect(button().getAttribute('aria-expanded')).toBe('false');
    fixture.componentRef.setInput('menuOpen', true);
    await fixture.whenStable();
    expect(button().getAttribute('aria-expanded')).toBe('true');
  });

  it('shows the user name, a sign-out button and the company selector for a superadmin', async () => {
    const { fixture, el } = setup(true);
    await fixture.whenStable();
    expect(el.textContent).toContain('Ana López');
    expect(el.textContent).toContain('Cerrar sesión');
    expect(el.querySelector('app-company-selector')).not.toBeNull();
  });

  it('hides the company selector for a dispatcher', async () => {
    const { fixture, el } = setup(false);
    await fixture.whenStable();
    expect(el.querySelector('app-company-selector')).toBeNull();
  });
});
