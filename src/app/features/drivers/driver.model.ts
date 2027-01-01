export interface Driver {
  id: string;
  corporateUserId: string;
  name: string;
  email: string | null;
  /** Active corporate cards of the user. */
  cardNumbers: string[];
  /** The one card assigned for fuel loads. */
  cardNumber: string | null;
  vehicleId: string | null;
  vehiclePlate: string | null;
  missingCard: boolean;
  missingVehicle: boolean;
  inactiveInCorporate: boolean;
  /** Whether the driver has an account for the mobile app. */
  hasAppAccess: boolean;
}

/** Credentials of a new app account; the temporary password is returned only once. */
export interface DriverAppAccess {
  email: string;
  temporaryPassword: string;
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

/** A null `vehicleId` clears the usual vehicle; a null `cardNumber` clears the assigned card. */
export interface SetDriverAssignmentRequest {
  vehicleId: string | null;
  cardNumber: string | null;
}
