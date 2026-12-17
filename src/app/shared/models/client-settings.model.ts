export interface ClientSettings {
  clientId: string;
  clientName: string;
  performanceTolerancePercent: number;
  priceTolerancePercent: number;
  defaultKmPerDay: number;
  splittingWindowHours: number;
  restrictedHoursStart: number;
  restrictedHoursEnd: number;
  updatedAt: string | null;
  updatedBy: string | null;
}
