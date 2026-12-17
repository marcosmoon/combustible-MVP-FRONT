import { StatusBadgeTone } from '../status-badge/status-badge';

export type CellFormat =
  'text' | 'number' | 'integer' | 'currency' | 'liters' | 'date' | 'datetime' | 'badge';

export interface TableColumn<T> {
  readonly id: string;
  readonly header: string;
  readonly value: (row: T) => string | number | null;
  readonly format?: CellFormat;
  readonly align?: 'start' | 'end';
  /** Tone of the badge when `format` is `badge`; defaults to the alert tone. */
  readonly tone?: (row: T) => StatusBadgeTone;
}

export interface TableAction<T> {
  readonly id: string;
  readonly label: string;
  readonly ariaLabel?: (row: T) => string;
  readonly variant?: 'primary' | 'secondary' | 'danger';
  readonly visible?: (row: T) => boolean;
  readonly disabled?: (row: T) => boolean;
}

export interface TableActionEvent<T> {
  readonly actionId: string;
  readonly row: T;
}
