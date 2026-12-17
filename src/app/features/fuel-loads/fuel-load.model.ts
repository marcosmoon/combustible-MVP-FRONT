export interface CaptureFuelLoadRequest {
  cardNumber: string;
  fuelStationId: string;
  loadDate: string;
  amount: number;
  pricePerLiter: number;
}

export type FuelLoadLink = 'Complete' | 'WithoutDriver' | 'WithoutVehicle';

/** Badge text per link state; a complete load has no badge. */
export const FUEL_LOAD_LINK_LABELS: Readonly<Record<FuelLoadLink, string | null>> = {
  Complete: null,
  WithoutDriver: 'Sin conductor',
  WithoutVehicle: 'Sin vehículo',
};

export type LoadControl = 'TankCapacity' | 'FuelPrice' | 'ExpectedConsumption';
export type LoadCheckResult = 'Passed' | 'Alert' | 'NotEvaluated';
export type LoadCheckSeverity = 'Critical' | 'Medium';

/** Overall result of a load, computed by the API (any alert, else any not evaluated, else passed). */
export type FuelLoadEvaluation = LoadCheckResult;

export const LOAD_CONTROL_LABELS: Readonly<Record<LoadControl, string>> = {
  TankCapacity: 'Capacidad del tanque',
  FuelPrice: 'Precio por litro',
  ExpectedConsumption: 'Consumo esperado',
};

export const LOAD_CHECK_RESULT_LABELS: Readonly<Record<LoadCheckResult, string>> = {
  Passed: 'Pasó',
  Alert: 'Alerta',
  NotEvaluated: 'No evaluado',
};

export const FUEL_LOAD_EVALUATION_LABELS: Readonly<Record<FuelLoadEvaluation, string>> =
  LOAD_CHECK_RESULT_LABELS;

export interface LoadCheck {
  control: LoadControl;
  result: LoadCheckResult;
  severity: LoadCheckSeverity | null;
  reason: string | null;
}

export interface FuelLoad {
  id: string;
  cardNumber: string;
  driverId: string | null;
  driverName: string | null;
  vehicleId: string | null;
  vehiclePlate: string | null;
  fuelStationId: string;
  fuelStationName: string;
  loadDate: string;
  amount: number;
  pricePerLiter: number;
  liters: number;
  loadLink: FuelLoadLink;
  evaluation: FuelLoadEvaluation;
  checks: LoadCheck[];
}

export interface FuelLoadQuery {
  vehicleId?: string;
  page: number;
  pageSize: number;
}
