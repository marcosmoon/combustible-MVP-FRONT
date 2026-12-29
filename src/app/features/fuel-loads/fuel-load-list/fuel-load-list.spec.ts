import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { PagedResponse } from '../../../shared/models/paged-response';
import { Vehicle } from '../../vehicles/vehicle.model';
import { VehiclesService } from '../../vehicles/vehicles.service';
import { AttachTicketRequest, FuelLoad, FuelLoadQuery } from '../fuel-load.model';
import { FuelLoadsService } from '../fuel-loads.service';
import { FUEL_LOADS_CSV_HEADER } from '../fuel-loads-csv';
import { FuelLoadList } from './fuel-load-list';

function badgeTexts(el: HTMLElement): (string | undefined)[] {
  return Array.from(el.querySelectorAll('tbody app-status-badge')).map((b) =>
    b.textContent?.trim(),
  );
}

function load(overrides: Partial<FuelLoad> = {}): FuelLoad {
  return {
    id: 'l1',
    cardNumber: 'T-123',
    driverId: 'd1',
    driverName: 'Ana',
    vehicleId: 'v1',
    vehiclePlate: 'ABC-123',
    fuelStationId: 's1',
    fuelStationName: 'Estación Centro',
    loadDate: '2026-12-09',
    loadTime: '14:30',
    odometer: 45230,
    routeKm: 140,
    ticketUuid: null,
    ticketAmount: null,
    hasTicket: false,
    faceMatch: true,
    gpsOnStation: true,
    odometerPhoto: true,
    amount: 1234.5,
    pricePerLiter: 25,
    liters: 49.38,
    loadLink: 'Complete',
    evaluation: 'NotEvaluated',
    authorization: 'Authorized',
    vehicleCorrected: false,
    releasedAt: null,
    releasedBy: null,
    releaseReason: null,
    amountCap: null,
    alertCount: 0,
    checks: [],
    ...overrides,
  };
}

function page<T>(items: T[]): PagedResponse<T> {
  return { items, page: 1, pageSize: 20, total: items.length };
}

function actionLabels(el: HTMLElement): (string | undefined)[] {
  return Array.from(el.querySelectorAll('tbody td button')).map((b) => b.textContent?.trim());
}

const vehicles = [
  { id: 'v1', plate: 'ABC-123' },
  { id: 'v2', plate: 'XYZ-789' },
] as Vehicle[];

describe('FuelLoadList', () => {
  function setup(
    list: (q: FuelLoadQuery) => Observable<PagedResponse<FuelLoad>>,
    vehicleList: () => Observable<PagedResponse<Vehicle>> = () => of(page(vehicles)),
  ) {
    const service = {
      list: vi.fn(list),
      attachTicket: vi.fn((_id: string, _request: AttachTicketRequest) => of(load())),
      importLoads: vi.fn(() => of({ imported: 1, duplicates: 0, errors: [] })),
    };
    TestBed.configureTestingModule({
      imports: [FuelLoadList],
      providers: [
        provideRouter([]),
        { provide: FuelLoadsService, useValue: service },
        { provide: VehiclesService, useValue: { list: vi.fn(vehicleList) } },
      ],
    });
    const fixture = TestBed.createComponent(FuelLoadList);
    return { fixture, el: fixture.nativeElement as HTMLElement, service };
  }

  it('renders the loads with es-MX formats', async () => {
    const { fixture, el } = setup(() => of(page([load()])));
    await fixture.whenStable();

    const row = el.querySelector('tbody tr');
    expect(row?.textContent).toContain('09/12/2026');
    expect(row?.textContent).toContain('Estación Centro');
    expect(row?.textContent).toContain('Ana');
    expect(row?.textContent).toContain('ABC-123');
    expect(row?.textContent).toContain('$1,234.50');
    expect(row?.textContent).toContain('49.38 L');
    expect(el.querySelector('a[href="/fuel-loads/new"]')?.textContent).toContain('Registrar carga');
  });

  it('shows the time and the ticket state', async () => {
    const { fixture, el } = setup(() =>
      of(page([load({ odometer: 45230 }), load({ id: 'l2', odometer: null, hasTicket: true })])),
    );
    await fixture.whenStable();

    const headers = Array.from(el.querySelectorAll('thead th')).map((h) => h.textContent?.trim());
    expect(headers).toEqual(expect.arrayContaining(['Fecha y hora', 'Ticket']));
    const rows = el.querySelectorAll('tbody tr');
    expect(rows[0].textContent).toContain('14:30');
    expect(rows[0].textContent).toContain('Pendiente');
    expect(rows[1].textContent).toContain('Comprobado');
  });

  it('colors each state by what it means', async () => {
    const { fixture, el } = setup(() => of(page([load({ hasTicket: true })])));
    await fixture.whenStable();

    const tone = (label: string) =>
      Array.from(el.querySelectorAll('tbody app-status-badge')).find(
        (badge) => badge.textContent?.trim() === label,
      )?.className;
    expect(tone('Autorizada')).toContain('status-badge--success');
    expect(tone('Comprobado')).toContain('status-badge--success');
  });

  it('labels loads without driver', async () => {
    const { fixture, el } = setup(() =>
      of(
        page([
          load({
            driverId: null,
            driverName: null,
            vehicleId: null,
            vehiclePlate: null,
            loadLink: 'WithoutDriver',
          }),
        ]),
      ),
    );
    await fixture.whenStable();

    expect(el.querySelector('tbody tr')?.textContent).toContain('Sin conductor');
    expect(el.querySelector('tbody tr')?.textContent).toContain('Sin vehículo');
  });

  it('labels loads without vehicle', async () => {
    const { fixture, el } = setup(() =>
      of(page([load({ vehicleId: null, vehiclePlate: null, loadLink: 'WithoutVehicle' })])),
    );
    await fixture.whenStable();

    expect(el.querySelector('tbody tr')?.textContent).toContain('Sin vehículo');
  });

  it('shows no link label for complete loads', async () => {
    const { fixture, el } = setup(() => of(page([load()])));
    await fixture.whenStable();

    expect(badgeTexts(el)).toEqual(['No evaluado', 'Autorizada', 'Pendiente']);
  });

  it.each([
    ['Passed', 'Pasó'],
    ['Alert', 'Alerta'],
    ['NotEvaluated', 'No evaluado'],
  ] as const)('shows the %s evaluation of the API as "%s"', async (evaluation, label) => {
    const { fixture, el } = setup(() => of(page([load({ evaluation })])));
    await fixture.whenStable();

    const headers = Array.from(el.querySelectorAll('thead th')).map((h) => h.textContent?.trim());
    expect(headers).toContain('Resultado');
    expect(badgeTexts(el)).toEqual([label, 'Autorizada', 'Pendiente']);
  });

  it('shows the empty state', async () => {
    const { fixture, el } = setup(() => of(page<FuelLoad>([])));
    await fixture.whenStable();

    expect(el.textContent).toContain('Aún no hay cargas');
  });

  it('says the filters found nothing instead of claiming there are no loads', async () => {
    const { fixture, el } = setup(() => of(page<FuelLoad>([])));
    await fixture.whenStable();

    const select = el.querySelector<HTMLSelectElement>('#filter-vehicle')!;
    select.value = 'v2';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(el.textContent).toContain('No hay cargas con estos filtros.');
  });

  it('shows the error notice when the list fails', async () => {
    const { fixture, el } = setup(() => throwError(() => new HttpErrorResponse({ status: 500 })));
    await fixture.whenStable();

    expect(el.querySelector('app-api-error-notice')).not.toBeNull();
    expect(el.querySelector('table')).toBeNull();
  });

  it('filters by vehicle and goes back to the first page', async () => {
    const { fixture, el, service } = setup(() => of(page([load()])));
    await fixture.whenStable();
    expect(service.list).toHaveBeenLastCalledWith({
      vehicleId: undefined,
      page: 1,
      pageSize: 20,
    });
    const options = Array.from(el.querySelectorAll('#filter-vehicle option')).map((o) =>
      o.textContent?.trim(),
    );
    expect(options).toEqual([
      'Todos',
      expect.stringMatching(/^ABC-123 · /),
      expect.stringMatching(/^XYZ-789 · /),
    ]);

    const select = el.querySelector<HTMLSelectElement>('#filter-vehicle')!;
    select.value = 'v2';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(service.list).toHaveBeenLastCalledWith({ vehicleId: 'v2', page: 1, pageSize: 20 });

    select.value = '';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(service.list).toHaveBeenLastCalledWith({
      vehicleId: undefined,
      page: 1,
      pageSize: 20,
    });
  });

  it('sends onlyAlerts only while the checkbox is checked and goes back to the first page', async () => {
    const { fixture, el, service } = setup(() => of(page([load()])));
    await fixture.whenStable();
    expect(service.list).toHaveBeenLastCalledWith({
      vehicleId: undefined,
      onlyAlerts: undefined,
      page: 1,
      pageSize: 20,
    });

    const box = el.querySelector<HTMLInputElement>('.filters__check input')!;
    expect(el.querySelector('.filters__check')?.textContent).toContain('Solo con alertas');
    box.checked = true;
    box.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(service.list).toHaveBeenLastCalledWith({
      vehicleId: undefined,
      onlyAlerts: true,
      page: 1,
      pageSize: 20,
    });

    box.checked = false;
    box.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(service.list).toHaveBeenLastCalledWith({
      vehicleId: undefined,
      onlyAlerts: undefined,
      page: 1,
      pageSize: 20,
    });
  });

  it('shows the authorization column with a badge per load', async () => {
    const { fixture, el } = setup(() =>
      of(page([load(), load({ id: 'l2', authorization: 'Unauthorized' })])),
    );
    await fixture.whenStable();

    const headers = Array.from(el.querySelectorAll('thead th')).map((h) => h.textContent?.trim());
    expect(headers).toContain('Autorización');
    expect(badgeTexts(el)).toContain('Autorizada');
    expect(badgeTexts(el)).toContain('No autorizada');
  });

  it('sends the authorization filter, omits it for Todas and goes back to the first page', async () => {
    const { fixture, el, service } = setup(() => of(page([load()])));
    await fixture.whenStable();
    const select = el.querySelector<HTMLSelectElement>('#filter-authorization')!;
    expect(Array.from(select.options).map((o) => o.textContent?.trim())).toEqual([
      'Todas',
      'Autorizadas',
      'No autorizadas',
    ]);
    expect(service.list.mock.lastCall?.[0].authorization).toBeUndefined();

    select.value = 'Unauthorized';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(service.list.mock.lastCall?.[0]).toMatchObject({
      authorization: 'Unauthorized',
      page: 1,
    });

    select.value = 'Authorized';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(service.list.mock.lastCall?.[0].authorization).toBe('Authorized');

    select.value = '';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(service.list.mock.lastCall?.[0].authorization).toBeUndefined();
  });

  it('shows a specific empty message when filtering only alerts', async () => {
    const { fixture, el } = setup(() => of(page<FuelLoad>([])));
    await fixture.whenStable();
    const box = el.querySelector<HTMLInputElement>('.filters__check input')!;
    box.checked = true;
    box.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(el.textContent).toContain('No hay cargas con alertas.');
  });

  it('keeps the table when only the vehicle options fail', async () => {
    const { fixture, el } = setup(
      () => of(page([load()])),
      () => throwError(() => new HttpErrorResponse({ status: 500 })),
    );
    await fixture.whenStable();

    expect(el.querySelector('tbody tr')).not.toBeNull();
    expect(el.querySelector<HTMLSelectElement>('#filter-vehicle')?.disabled).toBe(true);
  });

  it('offers "Adjuntar ticket" only on loads without ticket', async () => {
    const { fixture, el } = setup(() =>
      of(
        page([
          load({ id: 'l1', hasTicket: false }),
          load({ id: 'l2', hasTicket: true, ticketUuid: 'u' }),
        ]),
      ),
    );
    await fixture.whenStable();

    const rows = Array.from(el.querySelectorAll('tbody tr'));
    expect(actionLabels(rows[0] as HTMLElement)).toEqual(['Ver detalle', 'Adjuntar ticket']);
    expect(actionLabels(rows[1] as HTMLElement)).toEqual(['Ver detalle']);
  });

  it('opens the detail of the load from "Ver detalle"', async () => {
    const { fixture, el } = setup(() => of(page([load({ id: 'l7' })])));
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    await fixture.whenStable();
    (el.querySelector('tbody button') as HTMLButtonElement).click();

    expect(navigate).toHaveBeenCalledWith(['/fuel-loads', 'l7']);
  });

  it('attaches the ticket from the dialog and reloads the list', async () => {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
    const { fixture, el, service } = setup(() => of(page([load({ id: 'l1' })])));
    document.body.appendChild(el);
    await fixture.whenStable();

    (
      Array.from(el.querySelectorAll<HTMLButtonElement>('tbody td button')).find(
        (b) => b.textContent?.trim() === 'Adjuntar ticket',
      ) as HTMLButtonElement
    ).click();
    await fixture.whenStable();
    expect(el.querySelector('dialog')?.open).toBe(true);

    const uuid = el.querySelector<HTMLInputElement>('#tk-uuid')!;
    uuid.value = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';
    uuid.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    el.querySelector('dialog form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
    await fixture.whenStable();

    expect(service.attachTicket).toHaveBeenCalledWith('l1', {
      ticketUuid: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
    });
    expect(service.list).toHaveBeenCalledTimes(2);
    expect(el.querySelector('dialog')?.open).toBe(false);
    el.remove();
  });

  it('opens the import dialog from the header and refreshes the list after importing', async () => {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
    const { fixture, el, service } = setup(() => of(page([load()])));
    document.body.appendChild(el);
    await fixture.whenStable();

    const button = Array.from(el.querySelectorAll<HTMLButtonElement>('.page-header button')).find(
      (b) => b.textContent?.trim() === 'Importar cargas',
    );
    expect(button).toBeDefined();
    button!.click();
    await fixture.whenStable();
    const dialog = el.querySelector<HTMLDialogElement>('app-fuel-load-import dialog')!;
    expect(dialog.open).toBe(true);

    const file = el.querySelector<HTMLInputElement>('#fuel-load-import-file')!;
    Object.defineProperty(file, 'files', {
      configurable: true,
      value: {
        item: () =>
          new File(
            [`${FUEL_LOADS_CSV_HEADER}\n2026-12-09,14:30,ABC-123,,Norte,34.5,,25.54,45230,,,`],
            'cargas.csv',
          ),
      },
    });
    file.dispatchEvent(new Event('change'));
    await new Promise((resolve) => setTimeout(resolve, 20));
    await fixture.whenStable();
    await fixture.whenStable();

    expect(service.importLoads).toHaveBeenCalledTimes(1);
    expect(service.list).toHaveBeenCalledTimes(2);

    el.querySelector<HTMLButtonElement>('.fuel-load-import__actions button')!.click();
    await fixture.whenStable();
    expect(dialog.open).toBe(false);
    el.remove();
  });
});
