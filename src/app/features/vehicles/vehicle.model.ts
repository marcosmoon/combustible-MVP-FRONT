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

/** The same text in every vehicle selector, so the plate is not picked by mistake. */
export function vehicleLabel(vehicle: Pick<Vehicle, 'plate' | 'brand' | 'model'>): string {
  return `${vehicle.plate} · ${vehicle.brand} ${vehicle.model}`;
}

export function sourceLabel(source: VehicleValueSource): string {
  return source === 'Adjusted' ? 'Ajustado' : 'Catálogo';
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

/** A line of the import file: the model is found in the catalog by brand, model and year. */
export interface ImportVehicleRow {
  plate: string;
  brand: string;
  model: string;
  year: number | null;
  fuelType: string | null;
  tankLiters: number | null;
  kmPerLiter: number | null;
  kmPerDay: number | null;
}

export interface ImportVehiclesResult {
  /** `false` for the preview: nothing was saved. */
  applied: boolean;
  created: number;
  updated: number;
  /** `row` is the 1-based position among the rows sent. */
  errors: { row: number; message: string }[];
}
