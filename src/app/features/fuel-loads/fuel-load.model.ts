export interface CaptureFuelLoadRequest {
  cardNumber: string;
  fuelStationId: string;
  loadDate: string;
  amount: number;
  pricePerLiter: number;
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
}

export interface FuelLoadQuery {
  vehicleId?: string;
  page: number;
  pageSize: number;
}
