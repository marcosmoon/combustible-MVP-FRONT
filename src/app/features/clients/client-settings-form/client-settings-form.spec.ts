import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { ClientSettings } from '../../../shared/models/client-settings.model';
import { UpdateClientSettingsRequest } from '../client.model';
import { ClientsService } from '../clients.service';
import { ClientSettingsForm } from './client-settings-form';

const SETTINGS: ClientSettings = {
  clientId: 'c1',
  clientName: 'Empresa A',
  performanceTolerancePercent: 20,
  priceTolerancePercent: 5,
  defaultKmPerDay: 120,
  updatedAt: null,
  updatedBy: null,
};

describe('ClientSettingsForm', () => {
  afterEach(() => vi.restoreAllMocks());

  function setup(
    getSettings: () => ReturnType<ClientsService['getSettings']> = () => of(SETTINGS),
  ) {
    const service = {
      getSettings: vi.fn(getSettings),
      updateSettings: vi.fn((_clientId: string, request: UpdateClientSettingsRequest) => {
        const updated: ClientSettings = {
          ...SETTINGS,
          performanceTolerancePercent:
            request.performanceTolerancePercent ?? SETTINGS.performanceTolerancePercent,
          priceTolerancePercent: request.priceTolerancePercent ?? SETTINGS.priceTolerancePercent,
          defaultKmPerDay: request.defaultKmPerDay ?? SETTINGS.defaultKmPerDay,
          updatedAt: '2026-12-09T10:00:00Z',
          updatedBy: 'sin-autenticar',
        };
        return of(updated);
      }),
    };
    TestBed.configureTestingModule({
      imports: [ClientSettingsForm],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: 'c1' }) } },
        },
        { provide: ClientsService, useValue: service },
      ],
    });
    const fixture = TestBed.createComponent(ClientSettingsForm);
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, el, service };
  }

  async function load(fixture: ComponentFixture<ClientSettingsForm>): Promise<void> {
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
  }

  async function fill(
    fixture: ComponentFixture<ClientSettingsForm>,
    input: HTMLInputElement,
    value: string,
  ): Promise<void> {
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  function submitForm(el: HTMLElement): void {
    el.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
  }

  function input(el: HTMLElement, fieldId: string): HTMLInputElement {
    return el.querySelector(`#${fieldId}`) as HTMLInputElement;
  }

  it('loads the three parameters of the client', async () => {
    const { fixture, el } = setup();
    await load(fixture);

    expect(el.textContent).toContain('Parámetros de Empresa A');
    expect(input(el, 'client-performance-tolerance').value).toBe('20');
    expect(input(el, 'client-price-tolerance').value).toBe('5');
    expect(input(el, 'client-default-km').value).toBe('120');
  });

  it('sends the edited values and confirms the save', async () => {
    const { fixture, el, service } = setup();
    await load(fixture);

    await fill(fixture, input(el, 'client-price-tolerance'), '8');
    submitForm(el);
    await fixture.whenStable();

    expect(service.updateSettings).toHaveBeenCalledWith('c1', {
      performanceTolerancePercent: 20,
      priceTolerancePercent: 8,
      defaultKmPerDay: 120,
    });
    expect(input(el, 'client-price-tolerance').value).toBe('8');
    expect(el.textContent).toContain('Parámetros guardados.');
  });

  it('rejects tolerances outside 0..100 and km per day not positive', async () => {
    const { fixture, el, service } = setup();
    await load(fixture);

    await fill(fixture, input(el, 'client-performance-tolerance'), '101');
    await fill(fixture, input(el, 'client-price-tolerance'), '-1');
    await fill(fixture, input(el, 'client-default-km'), '0');
    submitForm(el);
    await fixture.whenStable();

    expect(service.updateSettings).not.toHaveBeenCalled();
    expect(el.textContent).toContain('La tolerancia de rendimiento debe estar entre 0 y 100.');
    expect(el.textContent).toContain('La tolerancia de precio debe estar entre 0 y 100.');
    expect(el.textContent).toContain('Los km por día por defecto deben ser mayores que cero.');
  });

  it('rejects km per day above the maximum', async () => {
    const { fixture, el, service } = setup();
    await load(fixture);

    await fill(fixture, input(el, 'client-default-km'), '1000000');
    submitForm(el);
    await fixture.whenStable();

    expect(service.updateSettings).not.toHaveBeenCalled();
    expect(el.textContent).toContain('no pueden ser mayores que 999,999.99.');
  });

  it('shows 400 field errors on their fields', async () => {
    const { fixture, el, service } = setup();
    service.updateSettings.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { errors: { priceTolerancePercent: ['La tolerancia no es válida.'] } },
          }),
      ),
    );
    await load(fixture);

    submitForm(el);
    await fixture.whenStable();

    expect(el.querySelector('#client-price-tolerance-error')?.textContent).toContain(
      'La tolerancia no es válida.',
    );
    expect(el.querySelector('app-api-error-notice')).toBeNull();
  });

  it('hides the confirmation when the user edits again', async () => {
    const { fixture, el } = setup();
    await load(fixture);

    await fill(fixture, input(el, 'client-price-tolerance'), '8');
    submitForm(el);
    await fixture.whenStable();
    expect(el.textContent).toContain('Parámetros guardados.');

    await fill(fixture, input(el, 'client-price-tolerance'), '9');
    fixture.detectChanges();

    expect(el.textContent).not.toContain('Parámetros guardados.');
  });

  it('shows the API error when saving fails on the server', async () => {
    const { fixture, el, service } = setup();
    service.updateSettings.mockReturnValue(
      throwError(
        () => new HttpErrorResponse({ status: 500, error: { detail: 'Falló el guardado.' } }),
      ),
    );
    await load(fixture);

    submitForm(el);
    await fixture.whenStable();

    expect(el.querySelector('app-api-error-notice')?.textContent).toContain('Falló el guardado.');
  });

  it('shows an error when the parameters cannot be loaded', async () => {
    const { fixture, el } = setup(() => throwError(() => new HttpErrorResponse({ status: 404 })));
    await load(fixture);

    expect(el.querySelector('app-api-error-notice')?.textContent).toContain(
      'No se pudieron cargar los parámetros del cliente.',
    );
    expect(el.querySelector('form')).toBeNull();
  });

  it('disables Guardar while the request is in flight', async () => {
    const { fixture, el, service } = setup();
    const pending = new Subject<ClientSettings>();
    service.updateSettings.mockReturnValue(pending);
    await load(fixture);

    submitForm(el);
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();

    expect(el.querySelector<HTMLButtonElement>('button[type=submit]')?.disabled).toBe(true);
    submitForm(el);
    expect(service.updateSettings).toHaveBeenCalledTimes(1);
  });
});
