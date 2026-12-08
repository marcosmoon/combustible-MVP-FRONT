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

  function choose(select: HTMLSelectElement, value: string): void {
    select.value = value;
    select.dispatchEvent(new Event('input'));
    select.dispatchEvent(new Event('change'));
  }

  function submitForm(el: HTMLElement): void {
    el.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
  }

  it('offers only the available corporate companies and requires one', async () => {
    const { fixture, el, service } = setup();
    await fixture.whenStable();

    expect(
      Array.from(el.querySelectorAll('#client-company option')).map((option) =>
        option.textContent?.trim(),
      ),
    ).toEqual(['Selecciona…', 'Empresa A — AAA010101AAA', 'Empresa B']);

    submitForm(el);
    await fixture.whenStable();

    expect(service.activate).not.toHaveBeenCalled();
    expect(el.textContent).toContain('Selecciona una empresa de la corporativa.');
  });

  it('activates the chosen company and returns to the list', async () => {
    const { fixture, el, service, navigate } = setup();
    await fixture.whenStable();

    choose(el.querySelector('#client-company') as HTMLSelectElement, 'empresa-b');
    submitForm(el);
    await fixture.whenStable();

    expect(service.activate).toHaveBeenCalledWith({ externalId: 'empresa-b' });
    expect(navigate).toHaveBeenCalledWith(['/clients']);
  });

  it('filters the companies by name or RFC', async () => {
    const { fixture, el } = setup();
    await fixture.whenStable();

    const search = el.querySelector('#client-search') as HTMLInputElement;
    search.value = 'aaa010';
    search.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(
      Array.from(el.querySelectorAll('#client-company option')).map((option) =>
        option.textContent?.trim(),
      ),
    ).toEqual(['Selecciona…', 'Empresa A — AAA010101AAA']);
  });

  it('explains when every corporate company is already activated', async () => {
    const { fixture, el } = setup([]);
    await fixture.whenStable();

    expect(el.textContent).toContain('Todas las empresas de la corporativa ya están activadas.');
  });

  it('shows an error when the corporate companies cannot be loaded', async () => {
    const { fixture, el } = setup([], () =>
      throwError(() => new HttpErrorResponse({ status: 500 })),
    );
    await fixture.whenStable();

    expect(el.querySelector('app-api-error-notice')?.textContent).toContain(
      'No se pudieron cargar las empresas de la corporativa.',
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

    choose(el.querySelector('#client-company') as HTMLSelectElement, 'empresa-a');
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

    choose(el.querySelector('#client-company') as HTMLSelectElement, 'empresa-a');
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

    choose(el.querySelector('#client-company') as HTMLSelectElement, 'empresa-a');
    submitForm(el);
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();

    expect(el.querySelector<HTMLButtonElement>('button[type=submit]')?.disabled).toBe(true);
    submitForm(el);
    expect(service.activate).toHaveBeenCalledTimes(1);
  });
});
