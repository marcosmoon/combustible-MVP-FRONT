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
