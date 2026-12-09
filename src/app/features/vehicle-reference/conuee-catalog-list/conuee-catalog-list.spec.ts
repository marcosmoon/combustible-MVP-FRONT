import { TestBed } from '@angular/core/testing';
import { Observable, Subject, of, throwError } from 'rxjs';
import { PagedResponse } from '../../../shared/models/paged-response';
import { CatalogItem, CatalogQuery, CatalogVersion } from '../conuee-catalog.model';
import { ConueeCatalogService } from '../conuee-catalog.service';
import { ConueeCatalogList } from './conuee-catalog-list';

function item(overrides: Partial<CatalogItem> = {}): CatalogItem {
  return {
    id: 'i1',
    brand: 'NISSAN',
    model: 'VERSA',
    year: 2026,
    fuelTypeText: 'Gasolina',
    combinedKmPerLiter: 17.5,
    isApplicable: true,
    notApplicableReason: null,
    versionId: 'v1',
    versionFileName: 'catalogo_rendimientos_2026.csv',
    versionImportedAt: '2026-02-03T09:15:00',
    versionSourceUrl: 'upload',
    allowedFuelTypeIds: [],
    ...overrides,
  };
}

function version(id: string, year: number): CatalogVersion {
  return {
    id,
    year,
    fileName: `catalogo_rendimientos_${year}.csv`,
    sourceUrl: 'upload',
    importedAt: '2026-02-03T09:15:00',
    isLatestForYear: true,
    totalRows: 1,
    importedCount: 1,
    notApplicableCount: 0,
    discardedCount: 0,
  };
}

function page(
  items: CatalogItem[],
  total = items.length,
  pageNumber = 1,
): PagedResponse<CatalogItem> {
  return { items, page: pageNumber, pageSize: 20, total };
}

describe('ConueeCatalogList', () => {
  afterEach(() => vi.useRealTimers());

  function setup(
    list: (query: CatalogQuery) => Observable<PagedResponse<CatalogItem>>,
    versions: () => Observable<CatalogVersion[]> = () =>
      of([version('v1', 2026), version('v0', 2025)]),
  ) {
    const service = {
      versions: vi.fn(versions),
      list: vi.fn(list),
    };
    TestBed.configureTestingModule({
      imports: [ConueeCatalogList],
      providers: [{ provide: ConueeCatalogService, useValue: service }],
    });
    const fixture = TestBed.createComponent(ConueeCatalogList);
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, el, service };
  }

  function lastQuery(service: { list: ReturnType<typeof vi.fn> }): CatalogQuery {
    return service.list.mock.calls.at(-1)?.[0] as CatalogQuery;
  }

  it('renders the rows with their formatted values', async () => {
    const { fixture, el } = setup(() =>
      of(
        page([
          item(),
          item({
            id: 'i2',
            combinedKmPerLiter: null,
            isApplicable: false,
            notApplicableReason: 'Eléctrico',
            versionSourceUrl: 'https://www.datos.gob.mx/x.csv',
          }),
        ]),
      ),
    );
    await fixture.whenStable();

    const rows = el.querySelectorAll('tbody tr');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('NISSAN');
    expect(rows[0].textContent).toContain('17.50');
    expect(rows[0].textContent).toContain('Archivo subido');
    expect(rows[0].textContent).toContain('03/02/2026 09:15');
    expect(rows[1].textContent).toContain('No · Eléctrico');
    expect(rows[1].textContent).toContain('—');
    expect(rows[1].textContent).toContain('www.datos.gob.mx');
    expect(el.textContent).toContain('Página 1 de 1 · 2 registros');
  });

  it('requests the chosen year and resets to page 1', async () => {
    const { fixture, el, service } = setup(() => of(page([item()], 60)));
    await fixture.whenStable();
    expect(lastQuery(service).year).toBeUndefined();

    const next = Array.from(el.querySelectorAll('app-pagination button')).at(
      -1,
    ) as HTMLButtonElement;
    next.click();
    await fixture.whenStable();
    expect(lastQuery(service).page).toBe(2);

    const year = el.querySelector('#filter-year') as HTMLSelectElement;
    year.value = '2025';
    year.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(lastQuery(service).year).toBe(2025);
    expect(lastQuery(service).page).toBe(1);
  });

  it('debounces the search text', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    const { fixture, el, service } = setup(() => of(page([item()])));
    await fixture.whenStable();
    const calls = service.list.mock.calls.length;

    const input = el.querySelector('#filter-search') as HTMLInputElement;
    input.value = 'ver';
    input.dispatchEvent(new Event('input'));
    input.value = 'versa';
    input.dispatchEvent(new Event('input'));
    vi.advanceTimersByTime(299);
    await fixture.whenStable();
    expect(service.list.mock.calls.length).toBe(calls);

    vi.advanceTimersByTime(1);
    await fixture.whenStable();
    expect(lastQuery(service).search).toBe('versa');
  });

  it('sends applicable=false when filtering by No', async () => {
    const { fixture, el, service } = setup(() => of(page([item()])));
    await fixture.whenStable();

    const select = el.querySelector('#filter-applicable') as HTMLSelectElement;
    select.value = 'false';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(lastQuery(service).applicable).toBe(false);
  });

  it('shows the error notice when the request fails', async () => {
    const { fixture, el } = setup(() => throwError(() => new Error('boom')));
    await fixture.whenStable();

    expect(el.querySelector('app-api-error-notice')).not.toBeNull();
    expect(el.querySelector('table')).toBeNull();
  });

  it('keeps the previous rows and total while the next page loads', async () => {
    const pending = new Subject<PagedResponse<CatalogItem>>();
    let calls = 0;
    const { fixture, el } = setup(() => (calls++ === 0 ? of(page([item()], 60)) : pending));
    await fixture.whenStable();

    const buttons = () => Array.from(el.querySelectorAll('app-pagination button'));
    (buttons().at(-1) as HTMLButtonElement).click();
    // The request stays pending, so the fixture never becomes stable: flush manually.
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();

    expect(el.querySelectorAll('tbody tr').length).toBe(1);
    expect(el.querySelector('.data-table')?.getAttribute('aria-busy')).toBe('true');
    expect(el.textContent).toContain('Página 2 de 3 · 60 registros');
    expect(buttons().every((button) => (button as HTMLButtonElement).disabled)).toBe(true);

    pending.next(page([item({ id: 'i9', brand: 'KIA' })], 60, 2));
    await fixture.whenStable();
    expect(el.querySelector('tbody tr')?.textContent).toContain('KIA');
  });

  it('shows a separate notice when versions fail and still renders the catalog', async () => {
    const { fixture, el } = setup(
      () => of(page([item()])),
      () => throwError(() => new Error('boom')),
    );
    await fixture.whenStable();

    expect(el.querySelector('app-api-error-notice')?.textContent).toContain(
      'No se pudieron cargar las versiones del catálogo.',
    );
    expect(el.querySelectorAll('tbody tr').length).toBe(1);
    expect((el.querySelector('#filter-year') as HTMLSelectElement).disabled).toBe(true);
    expect((el.querySelector('#filter-version') as HTMLSelectElement).disabled).toBe(true);
  });
});
