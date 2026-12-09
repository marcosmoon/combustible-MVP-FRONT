export type VehicleValueSource = 'Catalog' | 'Adjusted';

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
}

export interface SetVehicleStatusRequest {
  active: boolean;
}

export function sourceLabel(source: VehicleValueSource): string {
  return source === 'Adjusted' ? 'Ajustado' : 'Catálogo';
}
