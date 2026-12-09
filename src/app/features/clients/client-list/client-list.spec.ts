import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { Client } from '../client.model';
import { ClientsService } from '../clients.service';
import { ClientList } from './client-list';

const client: Client = {
  id: 'c1',
  externalId: 'empresa-a',
  name: 'Empresa A',
  activatedAt: '2026-12-08T12:00:00',
};

describe('ClientList', () => {
  afterEach(() => vi.restoreAllMocks());

  function setup(list: () => Observable<Client[]>) {
    const service = { list: vi.fn(list) };
    TestBed.configureTestingModule({
      imports: [ClientList],
      providers: [provideRouter([]), { provide: ClientsService, useValue: service }],
    });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(ClientList);
    return { fixture, el: fixture.nativeElement as HTMLElement, navigate };
  }

  it('renders the activated clients with their activation date', async () => {
    const { fixture, el } = setup(() => of([client]));
    await fixture.whenStable();

    const row = el.querySelector('tbody tr');
    expect(row?.textContent).toContain('Empresa A');
    expect(row?.textContent).toContain('08/12/2026');
    expect(el.querySelector('thead')?.textContent).toContain('Fecha de activación');
    expect(el.querySelector('a[href="/clients/new"]')?.textContent).toContain('Activar empresa');
  });

  it('navigates to the parameters of the chosen client', async () => {
    const { fixture, el, navigate } = setup(() => of([client]));
    await fixture.whenStable();

    const button = Array.from(el.querySelectorAll('button')).find((item) =>
      item.textContent?.includes('Editar parámetros'),
    );
    button?.click();

    expect(navigate).toHaveBeenCalledWith(['/clients', 'c1', 'settings']);
  });

  it('navigates to the users of the chosen client', async () => {
    const { fixture, el, navigate } = setup(() => of([client]));
    await fixture.whenStable();

    const button = Array.from(el.querySelectorAll('button')).find(
      (item) => item.textContent?.trim() === 'Usuarios',
    );
    button?.click();

    expect(navigate).toHaveBeenCalledWith(['/clients', 'c1', 'users']);
  });

  it('explains that there are no activated clients', async () => {
    const { fixture, el } = setup(() => of([]));
    await fixture.whenStable();

    expect(el.textContent).toContain('No hay empresas activadas.');
  });

  it('shows the error notice when the API fails', async () => {
    const { fixture, el } = setup(() => throwError(() => new Error('boom')));
    await fixture.whenStable();

    expect(el.querySelector('app-api-error-notice')).not.toBeNull();
  });
});
