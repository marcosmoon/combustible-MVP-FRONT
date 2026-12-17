import { ReportPeriod, ReportPeriodScope } from './report-period.model';

export function periodsOf(scope: ReportPeriodScope, defaultDays: number, days: number[]) {
  return days.map<ReportPeriod>((value) => ({
    id: `${scope}-${value}`,
    scope,
    days: value,
    isDefault: value === defaultDays,
  }));
}
