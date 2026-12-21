export type SpendGroupBy = 'vehicle' | 'driver';

export interface SpendReportTotals {
  amount: number;
  liters: number;
  loadsCount: number;
}

/** `id` is null for the «Sin asignar» group (loads without vehicle or driver). */
export interface SpendReportItem {
  id: string | null;
  name: string;
  amount: number;
  liters: number;
  loadsCount: number;
  averagePricePerLiter: number | null;
  score: number;
  criticalCount: number;
  mediumCount: number;
  lowCount: number;
}

export interface SpendReport {
  from: string;
  to: string;
  groupBy: SpendGroupBy;
  totals: SpendReportTotals;
  items: SpendReportItem[];
}
