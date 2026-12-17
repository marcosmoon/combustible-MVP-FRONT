export interface DailySpend {
  /** `YYYY-MM-DD`. */
  date: string;
  amount: number;
  liters: number;
  hasOpenCriticalAlert: boolean;
}

export interface VehicleRisk {
  vehicleId: string;
  plate: string;
  driverName: string | null;
  /** Weighted sum of the open alerts, computed by the API. */
  score: number;
  criticalCount: number;
  mediumCount: number;
  lowCount: number;
  loadsCount: number;
}

export interface Dashboard {
  from: string;
  to: string;
  loadsCount: number;
  totalAmount: number;
  totalLiters: number;
  averagePricePerLiter: number | null;
  unauthorizedCount: number;
  openAlertsCount: number;
  openCriticalAlertsCount: number;
  pendingTicketCount: number;
  daily: DailySpend[];
  vehicleRisk: VehicleRisk[];
}

export const DASHBOARD_PERIODS: readonly number[] = [7, 30, 90];
export const DEFAULT_DASHBOARD_DAYS = 30;
