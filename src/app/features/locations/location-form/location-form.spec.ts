import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { Location } from '../location.model';
import { LocationsService } from '../locations.service';
import { LocationForm } from './location-form';

function location(overrides: Partial<Location> = {}): Location {
  return {
    id: 'l1',
    name: 'Planta Norte',
    state: 'Nuevo León',
    municipality: null,
    address: null,
    active: true,
    ...overrides,
  };
}

describe('LocationForm', () => {
  afterEach(() => vi.restoreAllMocks());

  function setup(options: { id?: string } = {}) {
    const service = {
      get: vi.fn(() => of(location())),
      create: vi.fn(() => of(location())),
      update: vi.fn(() => of(location())),
      states: vi.fn(() => of(['Nuevo León', 'Puebla'])),
    };
    TestBed.configureTestingModule({
      imports: [LocationForm],
      providers: [
        provideRouter([]),
        { provide: LocationsService, useValue: service },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap(options.id ? { id: options.id } : {}) },
          },
        },
      ],
    });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(LocationForm);
    return { fixture, el: fixture.nativeElement as HTMLElement, service, navigate };
  }

  async function fill(
    fixture: { whenStable(): Promise<void> },
    el: HTMLElement,
    id: string,
    value: string,
  ) {
    const input = el.querySelector(`#${id}`) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  function submitForm(el: HTMLElement): void {
    el.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
  }

  it('creates a location sending null for the empty optional fields', async () => {
    const { fixture, el, service, navigate } = setup();
    await fixture.whenStable();
    await fill(fixture, el, 'loc-name', ' Planta Norte ');
    await fill(fixture, el, 'loc-state', 'Nuevo León');
    submitForm(el);
    await fixture.whenStable();

    expect(service.create).toHaveBeenCalledWith({
      name: 'Planta Norte',
      state: 'Nuevo León',
      municipality: null,
      address: null,
    });
    expect(navigate).toHaveBeenCalledWith('/locations');
  });

  it('requires the name', async () => {
    const { fixture, el, service } = setup();
    await fixture.whenStable();
    submitForm(el);
    await fixture.whenStable();

    expect(service.create).not.toHaveBeenCalled();
    expect(el.querySelector('#loc-name')?.getAttribute('aria-invalid')).toBe('true');
  });

  it('loads and updates an existing location', async () => {
    const { fixture, el, service, navigate } = setup({ id: 'l1' });
    await fixture.whenStable();

    expect((el.querySelector('#loc-name') as HTMLInputElement).value).toBe('Planta Norte');
    expect((el.querySelector('#loc-state') as HTMLSelectElement).value).toBe('Nuevo León');
    await fill(fixture, el, 'loc-municipality', 'Apodaca');
    submitForm(el);
    await fixture.whenStable();

    expect(service.update).toHaveBeenCalledWith('l1', {
      name: 'Planta Norte',
      state: 'Nuevo León',
      municipality: 'Apodaca',
      address: null,
    });
    expect(navigate).toHaveBeenCalledWith('/locations');
  });

  it('shows the duplicate name error on the field', async () => {
    const { fixture, el, service } = setup();
    service.create.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { errors: { name: ['Ya existe una ubicación con ese nombre.'] } },
          }),
      ),
    );
    await fixture.whenStable();
    await fill(fixture, el, 'loc-name', 'Planta Norte');
    submitForm(el);
    await fixture.whenStable();

    expect(el.textContent).toContain('Ya existe una ubicación con ese nombre.');
    expect(el.querySelector('#loc-name')?.getAttribute('aria-invalid')).toBe('true');
    expect(el.querySelector('app-api-error-notice')).toBeNull();
  });

  it('shows a generic notice when the save fails unexpectedly', async () => {
    const { fixture, el, service } = setup();
    service.create.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    await fixture.whenStable();
    await fill(fixture, el, 'loc-name', 'Planta Norte');
    submitForm(el);
    await fixture.whenStable();

    expect(el.querySelector('app-api-error-notice')?.textContent).toContain(
      'No se pudo guardar la ubicación. Intenta de nuevo.',
    );
  });
});
