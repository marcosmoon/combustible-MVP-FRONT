import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { Icon, IconName } from '../icon/icon';
import { Skeleton } from '../skeleton/skeleton';
import { StatusBadge } from '../status-badge/status-badge';
import { TableAction, TableActionEvent, TableColumn } from './data-table.model';

/** One icon per action id, so every table shows the same action the same way. */
const ACTION_ICONS: Readonly<Record<string, IconName>> = {
  alerts: 'alert',
  'attach-ticket': 'clip',
  deactivate: 'ban',
  detail: 'eye',
  edit: 'edit',
  odometer: 'gauge',
  pick: 'check',
  reactivate: 'refresh',
  remove: 'trash',
  review: 'check',
  settings: 'sliders',
  users: 'user',
  vehicle: 'truck',
};

@Component({
  imports: [CurrencyPipe, DatePipe, DecimalPipe, Icon, Skeleton, StatusBadge],
  selector: 'app-data-table',
  styleUrl: './data-table.scss',
  templateUrl: './data-table.html',
})
export class DataTable<T> {
  readonly caption = input.required<string>();
  readonly columns = input.required<readonly TableColumn<T>[]>();
  readonly rows = input.required<readonly T[]>();
  readonly trackBy = input.required<(row: T) => string>();
  readonly actions = input<readonly TableAction<T>[]>([]);
  readonly loading = input(false);
  /** Optional CSS class per row (e.g. to dim a reviewed alert). */
  readonly rowClass = input<(row: T) => string | null>(() => null);
  readonly emptyText = input('No hay registros.');
  readonly action = output<TableActionEvent<T>>();

  /** Plates, dates and names of a few letters never break in two lines. */
  protected isShort(value: string | number | null): boolean {
    return String(value ?? '').length <= 14;
  }

  protected iconFor(action: TableAction<T>): IconName | undefined {
    return ACTION_ICONS[action.id];
  }

  protected isVisible(action: TableAction<T>, row: T): boolean {
    return action.visible?.(row) ?? true;
  }

  protected isDisabled(action: TableAction<T>, row: T): boolean {
    return action.disabled?.(row) ?? false;
  }

  protected rowTrack = (index: number, row: T): string => this.trackBy()(row);
}
