export type TripStatus = 'Pending' | 'WithinMargin' | 'NeedsExplanation' | 'Explained';

export const TRIP_STATUS_LABELS: Readonly<Record<TripStatus, string>> = {
  Pending: 'Pendiente',
  WithinMargin: 'Dentro del margen',
  NeedsExplanation: 'Falta explicación',
  Explained: 'Explicada',
};

export interface Trip {
  id: string;
  date: string;
  driverId: string;
  driverName: string;
  vehicleId: string;
  vehiclePlate: string;
  routeId: string;
  routeName: string;
  plannedKm: number;
  odometerStart: number | null;
  odometerEnd: number | null;
  realKm: number | null;
  deviationPercent: number | null;
  explanation: string | null;
  status: TripStatus;
}

export interface TripQuery {
  from?: string;
  to?: string;
  driverId?: string;
  vehicleId?: string;
  page: number;
  pageSize: number;
}

export interface SaveTripRequest {
  date: string;
  driverId: string;
  vehicleId: string;
  routeId: string;
}

export interface SetOdometerRequest {
  odometerStart: number;
  odometerEnd: number | null;
  explanation: string | null;
}

/** One day of a driver in the weekly table. A cell without `assignmentId` is free. */
export interface WeekCell {
  date: string;
  assignmentId: string | null;
  vehicleId: string | null;
  vehiclePlate: string | null;
  routeId: string | null;
  routeName: string | null;
  /** The trip has its return odometer: it can no longer change. */
  closed: boolean;
  substitution: boolean;
  /** «Sustituye a Marta» or «Libre, la cubre Sofía», written by the API. */
  note: string | null;
}

export interface WeekDriver {
  driverId: string;
  driverName: string;
  usualVehicleId: string | null;
  usualPlate: string | null;
  days: WeekCell[];
}

export interface Week {
  from: string;
  to: string;
  drivers: WeekDriver[];
}

export interface TripOption {
  id: string;
  name: string;
}

/** A line of the import file: driver, vehicle and route by name or plate, as the CSV has them. */
export interface ImportTripRow {
  date: string | null;
  driver: string;
  plate: string;
  route: string;
}

export interface ImportTripsResult {
  imported: number;
  created: number;
  updated: number;
  /** `row` is the 1-based position among the rows sent. */
  errors: { row: number; message: string }[];
}
