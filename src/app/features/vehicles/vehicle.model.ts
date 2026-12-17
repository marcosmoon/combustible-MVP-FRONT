export type VehicleValueSource = 'Catalog' | 'Adjusted';

export type VehicleKmPerDaySource = 'Vehicle' | 'CompanyDefault';

export interface Vehicle {
  id: string;
  plate: string;
  vehicleModelId: string;
  brand: string;
  model: string;
  year: number;
  fuelTypeId: string;
  fuelTypeName: string;
  tankLiters: number;
  tankSource: VehicleValueSource;
  combinedKmPerLiter: number;
  performanceSource: VehicleValueSource;
  kmPerDay: number | null;
  effectiveKmPerDay: number;
  kmPerDaySource: VehicleKmPerDaySource;
  active: boolean;
}

export interface VehicleQuery {
  search?: string;
  page: number;
  pageSize: number;
}

export interface CreateVehicleRequest {
  plate: string;
  vehicleModelId: string;
}

export interface UpdateVehicleRequest {
  tankLiters: number;
  combinedKmPerLiter: number;
  kmPerDay: number | null;
}

export interface SetVehicleStatusRequest {
  active: boolean;
}

export function sourceLabel(source: VehicleValueSource): string {
  return source === 'Adjusted' ? 'Ajustado' : 'Catálogo';
}

export function kmPerDaySourceLabel(source: VehicleKmPerDaySource): string {
  return source === 'Vehicle' ? 'Vehículo' : 'Empresa';
}

export interface VehiclePerformanceItem {
  vehicleId: string;
  plate: string;
  active: boolean;
  expectedKmPerLiter: number;
  expectedSource: VehicleValueSource;
  /** Null with fewer than two authorized loads with odometer in the period. */
  actualKmPerLiter: number | null;
  kmTravelled: number;
  litersUsed: number;
  loadsCount: number;
  /** (actual − expected) ÷ expected × 100, computed by the API: negative means it yields less than expected. */
  deviationPercent: number | null;
  score: number;
}

export interface VehiclePerformance {
  from: string;
  to: string;
  /** Company tolerance: the mark drawn on the deviation bar. */
  toleranceMarkPercent: number;
  items: VehiclePerformanceItem[];
}

export const PERFORMANCE_PERIODS: readonly number[] = [30, 90, 180];
export const DEFAULT_PERFORMANCE_DAYS = 90;
