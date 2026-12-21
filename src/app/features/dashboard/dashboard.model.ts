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
  /** Rule D4, computed by the API: liters above the expected, price above the limit, and both added (MXN). */
  estimatedLossExcessLiters: number;
  estimatedLossOverprice: number;
  estimatedLossTotal: number;
  reviewedAlertsCount: number;
  /** Reviewed alerts that were a real deviation: the hits of the hypothesis. */
  confirmedAlertsCount: number;
  daily: DailySpend[];
  vehicleRisk: VehicleRisk[];
}
