import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { AvailableCompany, Client } from '../client.model';
import { ClientsService } from '../clients.service';
import { ClientActivate } from './client-activate';

const COMPANIES: AvailableCompany[] = [
  { externalId: 'empresa-a', name: 'Empresa A', rfc: 'AAA010101AAA' },
  { externalId: 'empresa-b', name: 'Empresa B', rfc: null },
];

function activatedClient(overrides: Partial<Client> = {}): Client {
  return {
    id: 'c1',
    externalId: 'empresa-a',
    name: 'Empresa A',
    activatedAt: '2026-12-08T12:00:00',
    ...overrides,
  };
}

describe('ClientActivate', () => {
  afterEach(() => vi.restoreAllMocks());

  function setup(
    companies: AvailableCompany[] = COMPANIES,
    listAvailable: () => ReturnType<ClientsService['listAvailable']> = () => of(companies),
  ) {
    const service = {
      listAvailable: vi.fn(listAvailable),
      activate: vi.fn(() => of(activatedClient())),
    };
    TestBed.configureTestingModule({
      imports: [ClientActivate],
      providers: [provideRouter([]), { provide: ClientsService, useValue: service }],
    });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(ClientActivate);
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, el, service, navigate };
  }

  function type(el: HTMLElement, text: string): void {
    const input = el.querySelector<HTMLInputElement>('#client-company')!;
    input.value = text;
    input.dispatchEvent(new Event('input'));
  }

  const listed = (el: HTMLElement) =>
    Array.from(el.querySelectorAll<HTMLOptionElement>('#client-companies option')).map(
      (option) => option.value,
    );

  function submitForm(el: HTMLElement): void {
    el.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
  }

  it('offers only the available corporate companies and requires one', async () => {
    const { fixture, el, service } = setup();
    await fixture.whenStable();

    expect(listed(el)).toEqual(['Empresa A — AAA010101AAA', 'Empresa B']);

    submitForm(el);
    await fixture.whenStable();

    expect(service.activate).not.toHaveBeenCalled();
    expect(el.textContent).toContain('Selecciona una empresa de la lista.');
  });

  it('activates the chosen company and returns to the list', async () => {
    const { fixture, el, service, navigate } = setup();
    await fixture.whenStable();

    type(el, 'Empresa B');
    submitForm(el);
    await fixture.whenStable();

    expect(service.activate).toHaveBeenCalledWith({ externalId: 'empresa-b' });
    expect(navigate).toHaveBeenCalledWith(['/clients']);
  });

  it('chooses a company only when the typed text is one of the list', async () => {
    const { fixture, el, service } = setup();
    await fixture.whenStable();

    type(el, 'Empresa');
    submitForm(el);
    await fixture.whenStable();

    expect(service.activate).not.toHaveBeenCalled();
  });

  it('explains when every corporate company is already activated', async () => {
    const { fixture, el } = setup([]);
    await fixture.whenStable();

    expect(el.textContent).toContain(
      'Todas las empresas del sistema corporativo ya están activadas.',
    );
  });

  it('shows an error when the corporate companies cannot be loaded', async () => {
    const { fixture, el } = setup([], () =>
      throwError(() => new HttpErrorResponse({ status: 500 })),
    );
    await fixture.whenStable();

    expect(el.querySelector('app-api-error-notice')?.textContent).toContain(
      'No se pudieron cargar las empresas del sistema corporativo.',
    );
    expect(el.querySelector('form')).toBeNull();
  });

  it('shows 400 field errors on the company field', async () => {
    const { fixture, el, service } = setup();
    service.activate.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { errors: { externalId: ['La empresa no existe en la corporativa.'] } },
          }),
      ),
    );
    await fixture.whenStable();

    type(el, 'Empresa A — AAA010101AAA');
    submitForm(el);
    await fixture.whenStable();

    expect(el.querySelector('#client-company-error')?.textContent).toContain(
      'La empresa no existe en la corporativa.',
    );
    expect(el.querySelector('app-api-error-notice')).toBeNull();
  });

  it('shows the API detail when the company is already activated', async () => {
    const { fixture, el, service } = setup();
    service.activate.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: { detail: 'La empresa ya está activada.' },
          }),
      ),
    );
    await fixture.whenStable();

    type(el, 'Empresa A — AAA010101AAA');
    submitForm(el);
    await fixture.whenStable();

    expect(el.querySelector('app-api-error-notice')?.textContent).toContain(
      'La empresa ya está activada.',
    );
  });

  it('disables Activar while the request is in flight', async () => {
    const { fixture, el, service } = setup();
    const pending = new Subject<Client>();
    service.activate.mockReturnValue(pending);
    await fixture.whenStable();

    type(el, 'Empresa A — AAA010101AAA');
    submitForm(el);
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();

    expect(el.querySelector<HTMLButtonElement>('button[type=submit]')?.disabled).toBe(true);
    submitForm(el);
    expect(service.activate).toHaveBeenCalledTimes(1);
  });
});
