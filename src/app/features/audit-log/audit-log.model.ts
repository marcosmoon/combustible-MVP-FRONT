export type AuditAction =
  | 'Created'
  | 'Updated'
  | 'Removed'
  | 'StatusChanged'
  | 'Reviewed'
  | 'Reopened'
  | 'Corrected'
  | 'Released';

/** One row of the change log, exactly as the API returns it. `before` / `after` are JSON text. */
export interface AuditEntry {
  id: string;
  companyId: string | null;
  companyName: string | null;
  occurredAt: string;
  userName: string;
  action: AuditAction;
  entityType: string;
  entityId: string | null;
  summary: string;
  before: string | null;
  after: string | null;
}

export interface AuditLogQuery {
  companyId?: string;
  entityType?: string;
  userName?: string;
  /** `yyyy-MM-dd`. */
  from?: string;
  /** `yyyy-MM-dd`. */
  to?: string;
  page: number;
  pageSize: number;
}

export const AUDIT_ACTION_LABELS: Readonly<Record<AuditAction, string>> = {
  Created: 'Alta',
  Updated: 'Cambio',
  Removed: 'Baja',
  StatusChanged: 'Cambio de estado',
  Reviewed: 'Revisión',
  Reopened: 'Reapertura',
  Corrected: 'Corrección',
  Released: 'Liberación',
};

export const AUDIT_ENTITY_TYPES: readonly { value: string; label: string }[] = [
  { value: 'ClientSettings', label: 'Reglas de la empresa' },
  { value: 'Vehicle', label: 'Vehículo' },
  { value: 'CompanyUser', label: 'Usuario' },
  { value: 'LoadCheck', label: 'Alerta' },
  { value: 'FuelLoad', label: 'Carga' },
  { value: 'ReportPeriod', label: 'Periodo de reporte' },
];

/** Label in Spanish; an unknown value from the API is shown as it comes. */
export function actionLabel(action: string): string {
  return AUDIT_ACTION_LABELS[action as AuditAction] ?? action;
}

export function entityTypeLabel(entityType: string): string {
  return AUDIT_ENTITY_TYPES.find((type) => type.value === entityType)?.label ?? entityType;
}
