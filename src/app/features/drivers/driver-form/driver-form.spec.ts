import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { AvailableDriver, Driver } from '../driver.model';
import { DriversService } from '../drivers.service';
import { DriverForm } from './driver-form';

const USERS: AvailableDriver[] = [
  { corporateUserId: 'u1', name: 'Ana Pérez', email: 'ana@a.mx' },
  { corporateUserId: 'u2', name: 'Beto Ruiz', email: null },
];

describe('DriverForm', () => {
  function setup(create: () => Observable<Driver> = () => of({} as Driver)) {
    const service = {
      listAvailable: vi.fn(() => of(USERS)),
      create: vi.fn(create),
    };
    TestBed.configureTestingModule({
      imports: [DriverForm],
      providers: [provideRouter([]), { provide: DriversService, useValue: service }],
    });
    const fixture = TestBed.createComponent(DriverForm);
    return { fixture, el: fixture.nativeElement as HTMLElement, service };
  }

  async function choose(
    fixture: ReturnType<typeof setup>['fixture'],
    el: HTMLElement,
    value: string,
  ) {
    await fixture.whenStable();
    const select = el.querySelector<HTMLSelectElement>('#driver-user')!;
    select.value = value;
    select.dispatchEvent(new Event('input'));
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
  }

  it('lists the available corporate users', async () => {
    const { fixture, el } = setup();
    await fixture.whenStable();

    const options = [...el.querySelectorAll('#driver-user option')].map((o) => o.textContent);
    expect(options).toEqual(['Selecciona…', 'Ana Pérez — ana@a.mx', 'Beto Ruiz']);
  });

  it('does not submit without a user', async () => {
    const { fixture, el, service } = setup();
    await fixture.whenStable();

    el.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();

    expect(service.create).not.toHaveBeenCalled();
    expect(el.textContent).toContain('Selecciona un usuario del sistema corporativo.');
  });

  it('creates the driver and goes back to the list', async () => {
    const { fixture, el, service } = setup();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    await choose(fixture, el, 'u2');

    el.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();

    expect(service.create).toHaveBeenCalledWith({ corporateUserId: 'u2' });
    expect(navigate).toHaveBeenCalledWith(['/drivers']);
  });

  it('shows the API message when the user is already a driver', async () => {
    const problem = {
      status: 409,
      error: { detail: 'Ese usuario ya es conductor de la empresa.' },
    };
    const { fixture, el } = setup(() => throwError(() => new HttpErrorResponse(problem)));
    await choose(fixture, el, 'u1');

    el.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();

    expect(el.querySelector('app-api-error-notice')?.textContent).toContain(
      'Ese usuario ya es conductor de la empresa.',
    );
  });
});
