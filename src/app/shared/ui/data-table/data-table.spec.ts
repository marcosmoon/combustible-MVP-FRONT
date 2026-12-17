import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DataTable } from './data-table';
import { TableAction, TableActionEvent, TableColumn } from './data-table.model';

interface Row {
  id: string;
  name: string;
  amount: number | null;
  liters: number;
  at: string;
  active: boolean;
}

@Component({
  imports: [DataTable],
  template: `
    <app-data-table
      caption="Prueba"
      [columns]="columns"
      [rows]="rows()"
      [actions]="actions"
      [loading]="loading()"
      [trackBy]="trackById"
      [rowClass]="rowClass"
      emptyText="Sin datos."
      (action)="last = $event"
    />
  `,
})
class Host {
  rows = signal<Row[]>([
    { id: '1', name: 'Uno', amount: 1234.5, liters: 10, at: '2026-01-02T10:30:00', active: true },
    { id: '2', name: 'Dos', amount: null, liters: 2.5, at: '2026-03-04T08:05:00', active: false },
  ]);
  loading = signal(false);
  last: TableActionEvent<Row> | null = null;
  readonly trackById = (row: Row): string => row.id;
  readonly rowClass = (row: Row): string | null => (row.active ? null : 'row--dimmed');
  readonly columns: TableColumn<Row>[] = [
    { id: 'name', header: 'Nombre', value: (r) => r.name },
    { id: 'amount', header: 'Monto', value: (r) => r.amount, format: 'currency', align: 'end' },
    { id: 'liters', header: 'Litros', value: (r) => r.liters, format: 'liters', align: 'end' },
    { id: 'at', header: 'Fecha', value: (r) => r.at, format: 'datetime' },
    {
      id: 'state',
      header: 'Estado',
      value: (r) => (r.active ? null : 'Inactivo'),
      format: 'badge',
      tone: () => 'warning',
    },
  ];
  readonly actions: TableAction<Row>[] = [
    { id: 'edit', label: 'Editar', ariaLabel: (r) => `Editar ${r.name}` },
    { id: 'off', label: 'Dar de baja', visible: (r) => r.active },
  ];
}

describe('DataTable', () => {
  async function setup() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('renders caption, scoped headers and formatted cells', async () => {
    const { el } = await setup();
    expect(el.querySelector('caption')?.textContent).toContain('Prueba');
    const headers = Array.from(el.querySelectorAll('th'));
    expect(headers.every((th) => th.getAttribute('scope') === 'col')).toBe(true);
    expect(headers.map((th) => th.textContent?.trim())).toEqual([
      'Nombre',
      'Monto',
      'Litros',
      'Fecha',
      'Estado',
      'Acciones',
    ]);
    const first = el.querySelectorAll('tbody tr')[0].textContent ?? '';
    expect(first).toContain('$1,234.50');
    expect(first).toContain('10.00 L');
    expect(first).toContain('02/01/2026 10:30');
    expect(el.querySelectorAll('tbody tr')[1].textContent).toContain('—');
  });

  it('renders badge cells as text and a dash when empty', async () => {
    const { el } = await setup();
    const rows = el.querySelectorAll('tbody tr');
    expect(rows[0].querySelector('app-status-badge')).toBeNull();
    expect(rows[1].querySelector('app-status-badge')?.textContent?.trim()).toBe('Inactivo');
  });

  it('emits the action with its row and honours visible()', async () => {
    const { fixture, el } = await setup();
    const rows = el.querySelectorAll('tbody tr');
    expect(rows[0].querySelectorAll('button').length).toBe(2);
    expect(rows[1].querySelectorAll('button').length).toBe(1);
    expect(rows[0].querySelector('button')?.getAttribute('aria-label')).toBe('Editar Uno');

    rows[0].querySelector('button')?.click();
    expect(fixture.componentInstance.last?.actionId).toBe('edit');
    expect(fixture.componentInstance.last?.row.id).toBe('1');
  });

  it('shows the empty text and the loading status', async () => {
    const { fixture, el } = await setup();
    fixture.componentInstance.rows.set([]);
    fixture.componentInstance.loading.set(true);
    fixture.changeDetectorRef.markForCheck();
    await fixture.whenStable();
    expect(el.querySelector('[role=status]')?.textContent).toContain('Cargando');
    expect(el.textContent).not.toContain('Sin datos.');

    fixture.componentInstance.loading.set(false);
    fixture.changeDetectorRef.markForCheck();
    await fixture.whenStable();
    expect(el.textContent).toContain('Sin datos.');
    expect(el.querySelector('table')).toBeNull();
  });

  it('keeps the table with aria-busy while loading and rows exist', async () => {
    const { fixture, el } = await setup();
    fixture.componentInstance.loading.set(true);
    await fixture.whenStable();

    expect(el.querySelector('[role=status]')?.textContent).toContain('Cargando');
    expect(el.querySelectorAll('tbody tr').length).toBe(2);
    expect(el.querySelector('.data-table')?.getAttribute('aria-busy')).toBe('true');
  });

  it('applies the row class and the badge tone of the column', async () => {
    const { el } = await setup();
    const rows = el.querySelectorAll('tbody tr');

    expect(rows[0].classList.contains('row--dimmed')).toBe(false);
    expect(rows[1].classList.contains('row--dimmed')).toBe(true);
    expect(
      rows[1].querySelector('app-status-badge')?.classList.contains('status-badge--warning'),
    ).toBe(true);
  });
});
