import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { Driver } from '../driver.model';
import { DriversService } from '../drivers.service';
import { DriverList } from './driver-list';

function driver(overrides: Partial<Driver> = {}): Driver {
  return {
    id: 'd1',
    corporateUserId: 'u1',
    name: 'Ana Pérez',
    email: 'ana@a.mx',
    cardNumbers: ['QR0001'],
    cardNumber: 'QR0001',
    vehicleId: 'v1',
    vehiclePlate: 'ABC-123',
    missingCard: false,
    missingVehicle: false,
    inactiveInCorporate: false,
    hasAppAccess: false,
    ...overrides,
  };
}

describe('DriverList', () => {
  beforeAll(() => {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
  });

  const button = (el: HTMLElement, text: string) =>
    Array.from(el.querySelectorAll('button')).find((item) => item.textContent?.trim() === text);

  function setup(list: () => Observable<Driver[]>, access: Partial<DriversService> = {}) {
    TestBed.configureTestingModule({
      imports: [DriverList],
      providers: [
        provideRouter([]),
        { provide: DriversService, useValue: { list: vi.fn(list), ...access } },
      ],
    });
    const fixture = TestBed.createComponent(DriverList);
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('renders the driver with the card from the corporate and the usual vehicle', async () => {
    const { fixture, el } = setup(() => of([driver()]));
    await fixture.whenStable();

    const row = el.querySelector('tbody tr');
    expect(row?.textContent).toContain('Ana Pérez');
    expect(row?.textContent).toContain('QR0001');
    expect(row?.textContent).toContain('ABC-123');
    expect(el.querySelector('a[href="/drivers/new"]')?.textContent).toContain('Agregar conductor');
  });

  it('shows the warnings the API flags', async () => {
    const { fixture, el } = setup(() =>
      of([
        driver({
          cardNumbers: [],
          cardNumber: null,
          vehicleId: null,
          vehiclePlate: null,
          missingCard: true,
          missingVehicle: true,
          inactiveInCorporate: true,
        }),
      ]),
    );
    await fixture.whenStable();

    const text = el.querySelector('tbody tr')?.textContent ?? '';
    expect(text).toContain('Sin tarjeta');
    expect(text).toContain('Sin vehículo');
    expect(text).toContain('Inactivo en el sistema corporativo');
  });

  it('navigates to the vehicle assignment', async () => {
    const { fixture, el } = setup(() => of([driver()]));
    await fixture.whenStable();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    el.querySelector<HTMLButtonElement>('tbody button')?.click();

    expect(navigate).toHaveBeenCalledWith(['/drivers', 'd1']);
  });

  it('gives app access and shows the temporary password once', async () => {
    const grantAppAccess = vi.fn(() => of({ email: 'ana@a.mx', temporaryPassword: 'Tmp-123' }));
    const { fixture, el } = setup(() => of([driver()]), { grantAppAccess });
    await fixture.whenStable();

    button(el, 'Dar acceso a la app')!.click();
    await fixture.whenStable();

    expect(grantAppAccess).toHaveBeenCalledWith('d1');
    expect(el.textContent).toContain('Tmp-123');
    const answer = fixture.componentInstance.canLeave();
    await fixture.whenStable();
    button(el, 'Salir de todos modos')!.click();
    await expect(answer).resolves.toBe(true);

    button(el, 'Ya la compartí')!.click();
    await fixture.whenStable();
    expect(el.textContent).not.toContain('Tmp-123');
  });

  it('removes app access after confirming', async () => {
    const revokeAppAccess = vi.fn(() => of(undefined));
    const { fixture, el } = setup(() => of([driver({ hasAppAccess: true })]), { revokeAppAccess });
    await fixture.whenStable();
    expect(button(el, 'Dar acceso a la app')).toBeUndefined();

    button(el, 'Quitar acceso')!.click();
    await fixture.whenStable();
    const dialog = el.querySelector('dialog')!;
    Array.from(dialog.querySelectorAll('button'))
      .find((item) => item.textContent?.trim() === 'Quitar acceso')!
      .click();
    await fixture.whenStable();

    expect(revokeAppAccess).toHaveBeenCalledWith('d1');
  });

  it('shows why the access could not be given', async () => {
    const grantAppAccess = vi.fn(() =>
      throwError(
        () => new HttpErrorResponse({ status: 409, error: { detail: 'Correo ya usado.' } }),
      ),
    );
    const { fixture, el } = setup(() => of([driver()]), { grantAppAccess });
    await fixture.whenStable();

    button(el, 'Dar acceso a la app')!.click();
    await fixture.whenStable();

    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Correo ya usado.');
  });

  it('shows the error notice when the request fails', async () => {
    const { fixture, el } = setup(() => throwError(() => new Error('boom')));
    await fixture.whenStable();

    expect(el.querySelector('app-api-error-notice')).not.toBeNull();
  });
});
