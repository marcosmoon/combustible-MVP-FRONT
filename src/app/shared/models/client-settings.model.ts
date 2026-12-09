export interface ClientSettings {
  clientId: string;
  clientName: string;
  performanceTolerancePercent: number;
  priceTolerancePercent: number;
  defaultKmPerDay: number;
  updatedAt: string | null;
  updatedBy: string | null;
}
