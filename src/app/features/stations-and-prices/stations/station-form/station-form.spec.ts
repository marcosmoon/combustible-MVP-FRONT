import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { State } from '../../states/state.model';
import { StatesService } from '../../states/states.service';
import { FuelStation } from '../station.model';
import { StationsService } from '../stations.service';
import { StationForm } from './station-form';

const STATE: State = { id: 'st1', cveEnt: '22', name: 'Querétaro' };

function savedStation(overrides: Partial<FuelStation> = {}): FuelStation {
  return {
    id: 's1',
    placeId: null,
    creId: null,
    name: 'ESTACION MANUAL',
    latitude: null,
    longitude: null,
    stateId: STATE.id,
    stateName: STATE.name,
    municipalityId: null,
    municipalityName: null,
    zoneName: STATE.name,
    origin: 'Manual',
    ...overrides,
  };
}

describe('StationForm', () => {
  afterEach(() => vi.restoreAllMocks());

  function setup() {
    const service = { create: vi.fn(() => of(savedStation())) };
    const statesService = { list: vi.fn(() => of([STATE])) };
    TestBed.configureTestingModule({
      imports: [StationForm],
      providers: [
        provideRouter([]),
        { provide: StationsService, useValue: service },
        { provide: StatesService, useValue: statesService },
      ],
    });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(StationForm);
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, el, service, statesService, navigate };
  }

  async function fill(
    fixture: { whenStable(): Promise<void> },
    input: HTMLInputElement,
    value: string,
  ) {
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  function choose(select: HTMLSelectElement, value: string): void {
    select.value = value;
    select.dispatchEvent(new Event('input'));
    select.dispatchEvent(new Event('change'));
  }

  function submitForm(el: HTMLElement): void {
    el.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
  }

  it('requires the name and the state before sending', async () => {
    const { fixture, el, service } = setup();
    await fixture.whenStable();

    expect(
      Array.from(el.querySelectorAll('#station-state option')).map((option) =>
        option.textContent?.trim(),
      ),
    ).toContain('Querétaro');

    submitForm(el);
    await fixture.whenStable();

    expect(service.create).not.toHaveBeenCalled();
    expect(el.querySelectorAll('.form-field__errors').length).toBe(2);
    expect(el.querySelector('#station-name')?.getAttribute('aria-invalid')).toBe('true');
  });

  it('sends the trimmed name and null for the optional fields', async () => {
    const { fixture, el, service, navigate } = setup();
    await fixture.whenStable();

    await fill(
      fixture,
      el.querySelector('#station-name') as HTMLInputElement,
      '  ESTACION MANUAL  ',
    );
    choose(el.querySelector('#station-state') as HTMLSelectElement, STATE.id);
    submitForm(el);
    await fixture.whenStable();

    expect(service.create).toHaveBeenCalledWith({
      name: 'ESTACION MANUAL',
      stateId: STATE.id,
      creId: null,
      latitude: null,
      longitude: null,
    });
    expect(navigate).toHaveBeenCalledWith(['/stations-and-prices/stations', 's1']);
  });

  it('sends the permit and the coordinates when they are captured', async () => {
    const { fixture, el, service } = setup();
    await fixture.whenStable();

    await fill(fixture, el.querySelector('#station-name') as HTMLInputElement, 'ESTACION MANUAL');
    choose(el.querySelector('#station-state') as HTMLSelectElement, STATE.id);
    await fill(fixture, el.querySelector('#station-permit') as HTMLInputElement, '  PL/123  ');
    await fill(fixture, el.querySelector('#station-latitude') as HTMLInputElement, '20.3');
    await fill(fixture, el.querySelector('#station-longitude') as HTMLInputElement, '-99.7');
    submitForm(el);
    await fixture.whenStable();

    expect(service.create).toHaveBeenCalledWith({
      name: 'ESTACION MANUAL',
      stateId: STATE.id,
      creId: 'PL/123',
      latitude: 20.3,
      longitude: -99.7,
    });
  });

  it('rejects coordinates captured alone', async () => {
    const { fixture, el, service } = setup();
    await fixture.whenStable();
    await fill(fixture, el.querySelector('#station-name') as HTMLInputElement, 'ESTACION MANUAL');
    choose(el.querySelector('#station-state') as HTMLSelectElement, STATE.id);

    await fill(fixture, el.querySelector('#station-longitude') as HTMLInputElement, '-99.7');
    submitForm(el);
    await fixture.whenStable();

    expect(service.create).not.toHaveBeenCalled();
    expect(el.textContent).toContain('Captura la latitud.');

    await fill(fixture, el.querySelector('#station-longitude') as HTMLInputElement, '');
    await fill(fixture, el.querySelector('#station-latitude') as HTMLInputElement, '20.3');
    submitForm(el);
    await fixture.whenStable();

    expect(service.create).not.toHaveBeenCalled();
    expect(el.textContent).toContain('Captura la longitud.');
  });

  it('shows 400 field errors on their fields', async () => {
    const { fixture, el, service } = setup();
    service.create.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { errors: { name: ['El nombre ya existe.'] } },
          }),
      ),
    );
    await fixture.whenStable();
    await fill(fixture, el.querySelector('#station-name') as HTMLInputElement, 'ESTACION MANUAL');
    choose(el.querySelector('#station-state') as HTMLSelectElement, STATE.id);
    submitForm(el);
    await fixture.whenStable();

    expect(el.querySelector('#station-name-error')?.textContent).toContain('El nombre ya existe.');
    expect(el.querySelector('#station-name')?.getAttribute('aria-describedby')).toContain(
      'station-name-error',
    );
    expect(el.querySelector('app-api-error-notice')).toBeNull();
  });

  it('shows the API detail in the notice on a server error', async () => {
    const { fixture, el, service } = setup();
    service.create.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 500,
            error: { detail: 'No se pudo guardar la estación.' },
          }),
      ),
    );
    await fixture.whenStable();
    await fill(fixture, el.querySelector('#station-name') as HTMLInputElement, 'ESTACION MANUAL');
    choose(el.querySelector('#station-state') as HTMLSelectElement, STATE.id);
    submitForm(el);
    await fixture.whenStable();

    expect(el.querySelector('app-api-error-notice')?.textContent).toContain(
      'No se pudo guardar la estación.',
    );
  });

  it('disables Guardar while the request is in flight', async () => {
    const { fixture, el, service } = setup();
    const pending = new Subject<FuelStation>();
    service.create.mockReturnValue(pending);
    await fixture.whenStable();
    await fill(fixture, el.querySelector('#station-name') as HTMLInputElement, 'ESTACION MANUAL');
    choose(el.querySelector('#station-state') as HTMLSelectElement, STATE.id);

    submitForm(el);
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();

    expect(el.querySelector<HTMLButtonElement>('button[type=submit]')?.disabled).toBe(true);
    submitForm(el);
    expect(service.create).toHaveBeenCalledTimes(1);
  });
});
