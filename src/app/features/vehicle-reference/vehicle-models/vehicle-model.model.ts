export type VehicleModelOrigin = 'Conuee' | 'Manual';

export interface FuelType {
  id: string;
  name: string;
  cneCode: string;
}

export interface VehicleModel {
  id: string;
  brand: string;
  model: string;
  year: number;
  fuelTypeId: string;
  fuelTypeName: string;
  combinedKmPerLiter: number;
  tankLiters: number;
  origin: VehicleModelOrigin;
  vehicleReferenceDataId: string | null;
  allowedFuelTypeIds: string[];
  conueeVersionFileName: string | null;
}

export interface VehicleModelQuery {
  search?: string;
  origin?: VehicleModelOrigin;
  page: number;
  pageSize: number;
}

export interface CreateFromConueeRequest {
  vehicleReferenceDataId: string;
  fuelTypeId: string | null;
  tankLiters: number;
}

export interface VehicleModelRequest {
  brand: string;
  model: string;
  year: number;
  fuelTypeId: string;
  combinedKmPerLiter: number;
  tankLiters: number;
}

export interface ApiValidationProblem {
  detail?: string;
  errors?: Record<string, string[]>;
}
