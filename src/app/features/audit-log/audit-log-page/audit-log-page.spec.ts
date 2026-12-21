import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';
import { PagedResponse } from '../../../shared/models/paged-response';
import { polyfillDialog } from '../../fuel-loads/fuel-load.testing';
import { Client } from '../../clients/client.model';
import { ClientsService } from '../../clients/clients.service';
import { AuditEntry, AuditLogQuery } from '../audit-log.model';
import { AuditLogService } from '../audit-log.service';
import { AuditLogPage } from './audit-log-page';

function page<T>(items: T[], total = items.length): PagedResponse<T> {
  return { items, page: 1, pageSize: 20, total };
}

function makeEntry(overrides: Partial<AuditEntry> = {}): AuditEntry {
  return {
    id: 'e1',
    companyId: 'c1',
    companyName: 'PEPSI',
    occurredAt: '2026-12-09T14:30:00',
    userName: 'ana@empresa.mx',
    action: 'Updated',
    entityType: 'Vehicle',
    entityId: 'v1',
    summary: 'Se cambió la placa',
    before: '{"plate":"AAA-111"}',
    after: '{"plate":"BBB-222"}',
    ...overrides,
  };
}

const clients = [
  { id: 'c1', externalId: 'x1', name: 'PEPSI', activatedAt: '2026-01-01' },
  { id: 'c2', externalId: 'x2', name: 'BIMBO', activatedAt: '2026-01-01' },
] as Client[];

describe('AuditLogPage', () => {
  beforeAll(polyfillDialog);
  afterEach(() => document.body.replaceChildren());

  function setup(list: (q: AuditLogQuery) => Observable<PagedResponse<AuditEntry>>) {
    const service = { list: vi.fn(list) };
    const clientsService = { list: vi.fn(() => of(clients)) };
    TestBed.configureTestingModule({
      imports: [AuditLogPage],
      providers: [
        { provide: AuditLogService, useValue: service },
        { provide: ClientsService, useValue: clientsService },
      ],
    });
    const fixture = TestBed.createComponent(AuditLogPage);
    document.body.appendChild(fixture.nativeElement);
    return { fixture, service, clientsService, el: fixture.nativeElement as HTMLElement };
  }

  function lastQuery(service: { list: ReturnType<typeof vi.fn> }): AuditLogQuery {
    return service.list.mock.calls.at(-1)![0] as AuditLogQuery;
  }

  async function fill(
    fixture: { whenStable(): Promise<void> },
    el: HTMLElement,
    id: string,
    value: string,
  ) {
    const control = el.querySelector<HTMLSelectElement | HTMLInputElement>(`#${id}`)!;
    control.value = value;
    control.dispatchEvent(new Event('change'));
    await fixture.whenStable();
  }

  it('renders the entries with Spanish labels', async () => {
    const { fixture, service, el } = setup(() => of(page([makeEntry()])));
    await fixture.whenStable();

    expect(lastQuery(service)).toMatchObject({ page: 1, pageSize: 20 });
    const row = el.querySelector('tbody tr')!;
    expect(row.textContent).toContain('09/12/2026 14:30');
    expect(row.textContent).toContain('PEPSI');
    expect(row.textContent).toContain('ana@empresa.mx');
    expect(row.textContent).toContain('Cambio');
    expect(row.textContent).toContain('Vehículo');
    expect(row.textContent).toContain('Se cambió la placa');
  });

  it('shows a dash when the entry has no company', async () => {
    const { fixture, el } = setup(() =>
      of(page([makeEntry({ companyId: null, companyName: null })])),
    );
    await fixture.whenStable();

    expect(el.querySelectorAll('tbody td')[1].textContent?.trim()).toBe('—');
  });

  it('lists the activated companies and the entity types as options', async () => {
    const { fixture, clientsService, el } = setup(() => of(page([])));
    await fixture.whenStable();

    expect(clientsService.list).toHaveBeenCalledTimes(1);
    const companies = Array.from(el.querySelectorAll('#filter-company option')).map((o) =>
      o.textContent?.trim(),
    );
    expect(companies).toEqual(['Todas', 'PEPSI', 'BIMBO']);
    const types = Array.from(el.querySelectorAll('#filter-entity option')).map((o) =>
      o.textContent?.trim(),
    );
    expect(types).toEqual([
      'Todos',
      'Reglas de la empresa',
      'Vehículo',
      'Usuario',
      'Alerta',
      'Carga',
      'Periodo de reporte',
    ]);
  });

  it('sends the filters and goes back to page 1 when one changes', async () => {
    const { fixture, service, el } = setup(() => of(page([makeEntry()], 60)));
    await fixture.whenStable();

    const next = () =>
      Array.from(el.querySelectorAll<HTMLButtonElement>('.pagination button')).find(
        (b) => b.textContent?.trim() === 'Siguiente',
      )!;
    next().click();
    await fixture.whenStable();
    expect(lastQuery(service).page).toBe(2);

    await fill(fixture, el, 'filter-company', 'c2');
    expect(lastQuery(service)).toMatchObject({ companyId: 'c2', page: 1 });

    next().click();
    await fixture.whenStable();
    expect(lastQuery(service).page).toBe(2);
    await fill(fixture, el, 'filter-entity', 'FuelLoad');
    expect(lastQuery(service)).toMatchObject({ companyId: 'c2', entityType: 'FuelLoad', page: 1 });

    await fill(fixture, el, 'filter-from', '2026-12-01');
    await fill(fixture, el, 'filter-to', '2026-12-15');
    expect(lastQuery(service)).toMatchObject({ from: '2026-12-01', to: '2026-12-15', page: 1 });
  });

  it('applies the user filter on change and on the button, not per keystroke', async () => {
    const { fixture, service, el } = setup(() => of(page([makeEntry()])));
    await fixture.whenStable();
    const calls = service.list.mock.calls.length;

    const input = el.querySelector<HTMLInputElement>('#filter-user')!;
    input.value = 'ana';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(service.list.mock.calls.length).toBe(calls);

    el.querySelector<HTMLButtonElement>('form button[type="submit"]')!.click();
    await fixture.whenStable();
    expect(lastQuery(service)).toMatchObject({ userName: 'ana', page: 1 });
  });

  it('shows the API error when the range is invalid and keeps the filters', async () => {
    const { fixture, el } = setup((q) =>
      q.from
        ? throwError(
            () =>
              new HttpErrorResponse({
                status: 400,
                error: { errors: { from: ['La fecha inicial no puede ser mayor que la final.'] } },
              }),
          )
        : of(page([makeEntry()])),
    );
    await fixture.whenStable();

    await fill(fixture, el, 'filter-from', '2026-12-20');
    expect(el.querySelector('[role="alert"]')?.textContent).toContain(
      'La fecha inicial no puede ser mayor que la final.',
    );
    expect(el.querySelector('table')).toBeNull();
    expect(el.querySelector<HTMLInputElement>('#filter-from')!.value).toBe('2026-12-20');
  });

  it('shows a generic notice when the list fails', async () => {
    const { fixture, el } = setup(() => throwError(() => new HttpErrorResponse({ status: 500 })));
    await fixture.whenStable();

    expect(el.querySelector('[role="alert"]')?.textContent).toContain('No se pudo cargar');
  });

  it('shows the empty state', async () => {
    const { fixture, el } = setup(() => of(page([])));
    await fixture.whenStable();

    expect(el.textContent).toContain('No hay cambios registrados con estos filtros.');
  });

  it('opens the detail with the before and after of each field', async () => {
    const { fixture, el } = setup(() => of(page([makeEntry()])));
    await fixture.whenStable();

    el.querySelector<HTMLButtonElement>('tbody button')!.click();
    await fixture.whenStable();

    const dialog = el.querySelector('dialog')!;
    expect(dialog.hasAttribute('open')).toBe(true);
    const cells = Array.from(dialog.querySelectorAll('tbody tr:first-child > *')).map((c) =>
      c.textContent?.trim(),
    );
    expect(cells).toEqual(['plate', 'AAA-111', 'BBB-222']);

    dialog.querySelector<HTMLButtonElement>('.audit-dialog__actions button')!.click();
    await fixture.whenStable();
    expect(dialog.hasAttribute('open')).toBe(false);
  });

  it('returns focus to the opener when the detail closes', async () => {
    const { fixture, el } = setup(() => of(page([makeEntry()])));
    await fixture.whenStable();

    const opener = el.querySelector<HTMLButtonElement>('tbody button')!;
    opener.focus();
    opener.click();
    await fixture.whenStable();
    el.querySelector<HTMLButtonElement>('.audit-dialog__actions button')!.click();
    await fixture.whenStable();

    expect(document.activeElement).toBe(opener);
  });

  it('shows the raw text when before or after is not valid JSON', async () => {
    const { fixture, el } = setup(() =>
      of(page([makeEntry({ before: 'texto libre', after: '{roto' })])),
    );
    await fixture.whenStable();

    el.querySelector<HTMLButtonElement>('tbody button')!.click();
    await fixture.whenStable();

    const raw = Array.from(el.querySelectorAll('dialog pre')).map((p) => p.textContent);
    expect(raw).toEqual(['texto libre', '{roto']);
    expect(el.querySelector('dialog table')).toBeNull();
  });
});
