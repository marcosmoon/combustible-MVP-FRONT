import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router, convertToParamMap, provideRouter, ActivatedRoute } from '@angular/router';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { PagedResponse } from '../../../shared/models/paged-response';
import { makeAlert, polyfillDialog } from '../../fuel-loads/fuel-load.testing';
import { Vehicle } from '../../vehicles/vehicle.model';
import { VehiclesService } from '../../vehicles/vehicles.service';
import { AlertItem, AlertQuery } from '../alert.model';
import { AlertsService } from '../alerts.service';
import { AlertList } from './alert-list';

function page<T>(items: T[]): PagedResponse<T> {
  return { items, page: 1, pageSize: 20, total: items.length };
}

const vehicles = [
  { id: 'v1', plate: 'ABC-123' },
  { id: 'v2', plate: 'XYZ-789' },
] as Vehicle[];

describe('AlertList', () => {
  beforeAll(polyfillDialog);
  afterEach(() => document.body.replaceChildren());

  function setup(
    list: (q: AlertQuery) => Observable<PagedResponse<AlertItem>>,
    queryParams: Record<string, string> = {},
  ) {
    const service = {
      list: vi.fn(list),
      review: vi.fn(() => of(makeAlert({ status: 'Reviewed' }))),
      reopen: vi.fn(() => of(makeAlert())),
    };
    const params = new BehaviorSubject(convertToParamMap(queryParams));
    TestBed.configureTestingModule({
      imports: [AlertList],
      providers: [
        provideRouter([]),
        { provide: AlertsService, useValue: service },
        { provide: VehiclesService, useValue: { list: vi.fn(() => of(page(vehicles))) } },
        {
          provide: ActivatedRoute,
          useValue: {
            queryParamMap: params.asObservable(),
            snapshot: { queryParamMap: convertToParamMap({}) },
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(AlertList);
    document.body.appendChild(fixture.nativeElement);
    return { fixture, service, params, el: fixture.nativeElement as HTMLElement };
  }

  function lastQuery(service: { list: ReturnType<typeof vi.fn> }): AlertQuery {
    return service.list.mock.calls.at(-1)![0] as AlertQuery;
  }

  async function choose(
    fixture: { whenStable(): Promise<void> },
    el: HTMLElement,
    id: string,
    value: string,
  ) {
    const select = el.querySelector<HTMLSelectElement | HTMLInputElement>(`#${id}`)!;
    select.value = value;
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
  }

  it('asks for the open alerts by default and renders them', async () => {
    const { fixture, service, el } = setup(() =>
      of(
        page([makeAlert(), makeAlert({ checkId: 'k2', severity: 'Medium', control: 'FuelPrice' })]),
      ),
    );
    await fixture.whenStable();

    expect(lastQuery(service)).toMatchObject({ status: 'Open', page: 1, pageSize: 20 });
    const row = el.querySelector('tbody tr');
    expect(row?.textContent).toContain('09/12/2026 14:30');
    expect(row?.textContent).toContain('ABC-123');
    expect(row?.textContent).toContain('Ana Pérez');
    expect(row?.textContent).toContain('Monto tope');
    expect(row?.textContent).toContain('Crítica');
    expect(row?.textContent).toContain('El importe supera el monto tope.');
    expect(el.querySelectorAll('tbody tr')[1].textContent).toContain('Media');
  });

  it('tags the informative alerts', async () => {
    const { fixture, el } = setup(() =>
      of(page([makeAlert({ control: 'Gps', informative: true })])),
    );
    await fixture.whenStable();

    expect(el.querySelector('tbody tr')?.textContent).toContain(
      'Presencia en la estación (Informativo)',
    );
  });

  it('shows an unauthorized load as one alert with its reasons and no stray colon', async () => {
    const { fixture, el } = setup(() =>
      of(
        page([
          makeAlert({
            unauthorized: true,
            reasons: ['AmountCap', 'FuelPrice'],
            status: 'Reviewed',
            reviewReason: 'Justified',
          }),
        ]),
      ),
    );
    await fixture.whenStable();

    const text = el.querySelector('tbody tr')!.textContent!;
    expect(text).toContain('Carga no autorizada: Monto tope,');
    expect(text).not.toContain('Justificada:');
  });

  it('shows the review note of a reviewed alert and dims the row', async () => {
    const { fixture, el } = setup(() =>
      of(page([makeAlert({ status: 'Reviewed', reviewNote: 'Ruta alterna' })])),
    );
    await fixture.whenStable();

    const row = el.querySelector('tbody tr')!;
    expect(row.textContent).toContain('Revisada');
    expect(row.textContent).toContain('Ruta alterna');
    expect(row.classList.contains('row--dimmed')).toBe(true);
    const labels = Array.from(row.querySelectorAll('button')).map((b) => b.textContent?.trim());
    expect(labels).toEqual(['Reabrir', 'Ver carga']);
  });

  it('turns every filter into a query parameter and goes back to page 1', async () => {
    const { fixture, service, el } = setup(() => of(page([makeAlert()])));
    await fixture.whenStable();

    await choose(fixture, el, 'filter-status', 'Reviewed');
    await choose(fixture, el, 'filter-severity', 'Medium');
    await choose(fixture, el, 'filter-vehicle', 'v2');
    await choose(fixture, el, 'filter-from', '2026-12-01');
    await choose(fixture, el, 'filter-to', '2026-12-15');

    expect(lastQuery(service)).toEqual({
      status: 'Reviewed',
      severity: 'Medium',
      vehicleId: 'v2',
      from: '2026-12-01',
      to: '2026-12-15',
      page: 1,
      pageSize: 20,
    });
  });

  it('can list every status', async () => {
    const { fixture, service, el } = setup(() => of(page([])));
    await fixture.whenStable();
    await choose(fixture, el, 'filter-status', '');

    expect(lastQuery(service).status).toBeUndefined();
  });

  it('preselects the vehicle of the link', async () => {
    const { fixture, service, el } = setup(() => of(page([])), { vehicleId: 'v2' });
    await fixture.whenStable();

    expect(lastQuery(service).vehicleId).toBe('v2');
    expect(el.querySelector<HTMLSelectElement>('#filter-vehicle')!.value).toBe('v2');
  });

  it('shows the empty state', async () => {
    const { fixture, el } = setup(() => of(page([])));
    await fixture.whenStable();

    expect(el.textContent).toContain('No hay alertas abiertas.');
  });

  it('shows the loading state', async () => {
    const { fixture, el } = setup(() => new Observable<PagedResponse<AlertItem>>());
    fixture.detectChanges();

    expect(el.querySelector('[role="status"]')?.textContent).toContain('Cargando');
  });

  it('shows the error notice when the list fails', async () => {
    const { fixture, el } = setup(() => throwError(() => new HttpErrorResponse({ status: 500 })));
    await fixture.whenStable();

    expect(el.querySelector('[role="alert"]')).not.toBeNull();
  });

  it('reviews an open alert with a reason and reloads the list', async () => {
    const { fixture, service, el } = setup(() => of(page([makeAlert()])));
    await fixture.whenStable();
    (el.querySelector('tbody button') as HTMLButtonElement).click();
    await fixture.whenStable();
    const reason = el.querySelector<HTMLSelectElement>('#rv-reason')!;
    reason.value = 'Justified';
    reason.dispatchEvent(new Event('input'));
    const note = el.querySelector<HTMLTextAreaElement>('#rv-note')!;
    note.value = 'Justificada';
    note.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    el.querySelector('app-review-dialog form')!.dispatchEvent(
      new Event('submit', { cancelable: true }),
    );
    await fixture.whenStable();
    await fixture.whenStable();

    expect(service.review).toHaveBeenCalledWith('k1', { reason: 'Justified', note: 'Justificada' });
    expect(service.list).toHaveBeenCalledTimes(2);
  });

  it('reopens a reviewed alert after confirming', async () => {
    const { fixture, service, el } = setup(() =>
      of(page([makeAlert({ status: 'Reviewed', reviewNote: 'x' })])),
    );
    await fixture.whenStable();
    (el.querySelector('tbody button') as HTMLButtonElement).click();
    await fixture.whenStable();
    (el.querySelector('app-confirm-dialog .btn--danger') as HTMLButtonElement).click();
    await fixture.whenStable();
    await fixture.whenStable();

    expect(service.reopen).toHaveBeenCalledWith('k1');
    expect(service.list).toHaveBeenCalledTimes(2);
  });

  it('opens the detail of the load', async () => {
    const { fixture, el } = setup(() => of(page([makeAlert({ loadId: 'l9' })])));
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    await fixture.whenStable();
    const detail = Array.from(el.querySelectorAll('tbody button')).find(
      (b) => b.textContent?.trim() === 'Ver carga',
    ) as HTMLButtonElement;
    detail.click();

    expect(navigate).toHaveBeenCalledWith(['/fuel-loads', 'l9']);
  });
});
