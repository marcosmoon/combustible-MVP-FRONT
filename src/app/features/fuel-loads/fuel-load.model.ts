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
  fuelStationId: string;
  fuelStationName: string;
  loadDate: string;
  amount: number;
  pricePerLiter: number;
}
