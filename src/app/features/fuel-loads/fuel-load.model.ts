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
}

export interface FuelLoadQuery {
  vehicleId?: string;
  page: number;
  pageSize: number;
}
