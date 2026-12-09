export interface Driver {
  id: string;
  corporateUserId: string;
  name: string;
  email: string | null;
  cardNumbers: string[];
  vehicleId: string | null;
  vehiclePlate: string | null;
  missingCard: boolean;
  missingVehicle: boolean;
  inactiveInCorporate: boolean;
}

/** A corporate user of the company who is not a driver yet. */
export interface AvailableDriver {
  corporateUserId: string;
  name: string;
  email: string | null;
}

export interface CreateDriverRequest {
  corporateUserId: string;
}

/** A null `vehicleId` clears the usual vehicle. */
export interface SetDriverVehicleRequest {
  vehicleId: string | null;
}
