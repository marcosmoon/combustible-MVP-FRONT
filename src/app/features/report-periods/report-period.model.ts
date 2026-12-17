export type ReportPeriodScope = 'Dashboard' | 'Performance';

export interface ReportPeriod {
  id: string;
  scope: ReportPeriodScope;
  days: number;
  isDefault: boolean;
}

export interface CreateReportPeriodRequest {
  scope: ReportPeriodScope;
  days: number;
  isDefault: boolean;
}

export interface UpdateReportPeriodRequest {
  days: number;
  isDefault: boolean;
}

export const REPORT_PERIOD_FIELDS = ['days', 'isDefault'] as const;
export const MIN_PERIOD_DAYS = 1;
export const MAX_PERIOD_DAYS = 365;

/** «N días» (singular for one day). */
export function periodLabel(days: number): string {
  return days === 1 ? '1 día' : `${days} días`;
}

/** Days of the default period, or null while there are no periods. */
export function defaultDays(periods: readonly ReportPeriod[]): number | null {
  return periods.find((period) => period.isDefault)?.days ?? null;
}
