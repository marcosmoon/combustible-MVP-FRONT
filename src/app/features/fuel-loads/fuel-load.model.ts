/** Body of the capture and of the preview: exactly one of card/vehicle and exactly one of liters/amount. */
export interface CaptureFuelLoadRequest {
  cardNumber?: string;
  vehicleId?: string;
  fuelStationId: string;
  /** `YYYY-MM-DD`, Mexico local date. */
  loadDate: string;
  /** `HH:mm`, Mexico local time. */
  loadTime: string;
  liters?: number;
  amount?: number;
  pricePerLiter: number;
  odometer: number;
  routeKm?: number;
  ticketUuid?: string;
  ticketAmount?: number;
  faceMatch?: boolean;
  gpsOnStation?: boolean;
  odometerPhoto?: boolean;
}

/** Body of `PUT /api/fuel-loads/{id}/ticket`; without an amount the API uses the load amount. */
export interface AttachTicketRequest {
  ticketUuid: string;
  ticketAmount?: number;
}

/**
 * A line of the batch import. Exactly one of `plate`/`card` and one of `liters`/`amount` must be
 * set; the API checks it (and `station` may be a CRE permit or a name). Empty cells are omitted.
 */
export interface ImportFuelLoadRow {
  plate?: string;
  card?: string;
  station: string;
  /** `YYYY-MM-DD`, Mexico local date. */
  loadDate: string;
  /** `HH:mm`, Mexico local time. */
  loadTime: string;
  liters?: number;
  amount?: number;
  pricePerLiter: number;
  odometer: number;
  routeKm?: number;
  ticketUuid?: string;
  ticketAmount?: number;
}

export interface ImportFuelLoadError {
  /** 1-based position among the rows sent. */
  row: number;
  message: string;
}

export interface ImportFuelLoadsResponse {
  imported: number;
  /** Loads that already existed; they are skipped, not an error. */
  duplicates: number;
  errors: ImportFuelLoadError[];
}

export type FuelLoadLink = 'Complete' | 'WithoutDriver' | 'WithoutVehicle';

/** Badge text per link state; a complete load has no badge. */
export const FUEL_LOAD_LINK_LABELS: Readonly<Record<FuelLoadLink, string | null>> = {
  Complete: null,
  WithoutDriver: 'Sin conductor',
  WithoutVehicle: 'Sin vehículo',
};

export type LoadControl =
  | 'TankCapacity'
  | 'FuelPrice'
  | 'ExpectedConsumption'
  | 'OdometerConsistency'
  | 'ActualYield'
  | 'Splitting'
  | 'Schedule'
  | 'Identity'
  | 'Gps'
  | 'OdometerPhoto'
  | 'AmountCap'
  | 'TicketDuplicate'
  | 'TicketAmount'
  | 'TicketDeadline';
export type LoadCheckResult = 'Passed' | 'Alert' | 'NotEvaluated';
export type LoadCheckSeverity = 'Critical' | 'Medium' | 'Low';

export const MAX_RELEASE_REASON_LENGTH = 140;

export type FuelLoadAuthorization = 'Authorized' | 'Unauthorized';

export const FUEL_LOAD_AUTHORIZATION_LABELS: Readonly<Record<FuelLoadAuthorization, string>> = {
  Authorized: 'Autorizada',
  Unauthorized: 'No autorizada',
};

/** Overall result of a load, computed by the API (any alert, else any not evaluated, else passed). */
export type FuelLoadEvaluation = LoadCheckResult;

export const LOAD_CONTROL_LABELS: Readonly<Record<LoadControl, string>> = {
  TankCapacity: 'Capacidad del tanque',
  FuelPrice: 'Precio por litro',
  ExpectedConsumption: 'Consumo esperado',
  OdometerConsistency: 'Odómetro coherente',
  ActualYield: 'Litros vs km',
  Splitting: 'Fraccionamiento',
  Schedule: 'Horario permitido',
  Identity: 'Identidad del conductor',
  Gps: 'Presencia en la estación',
  OdometerPhoto: 'Foto del odómetro',
  AmountCap: 'Monto tope',
  TicketDuplicate: 'Ticket no duplicado',
  TicketAmount: 'Ticket coincide con el cargo',
  TicketDeadline: 'Plazo de comprobación',
};

export const LOAD_CHECK_RESULT_LABELS: Readonly<Record<LoadCheckResult, string>> = {
  Passed: 'Pasó',
  Alert: 'Alerta',
  NotEvaluated: 'No evaluado',
};

export const FUEL_LOAD_EVALUATION_LABELS: Readonly<Record<FuelLoadEvaluation, string>> =
  LOAD_CHECK_RESULT_LABELS;

export type LoadCheckValueOrigin =
  | 'Catalog'
  | 'Adjusted'
  | 'Ticket'
  | 'Calculated'
  | 'Station'
  | 'Zone'
  | 'ClientSettings'
  | 'Vehicle'
  | 'CompanyDefault'
  | 'Capture'
  | 'PreviousLoad'
  | 'OtherLoad';

export const LOAD_CHECK_SEVERITY_LABELS: Readonly<Record<LoadCheckSeverity, string>> = {
  Critical: 'Crítica',
  Medium: 'Media',
  Low: 'Baja',
};

export const LOAD_CHECK_ORIGIN_LABELS: Readonly<Record<LoadCheckValueOrigin, string>> = {
  Catalog: 'CONUEE',
  Adjusted: 'Ajuste del cliente',
  Ticket: 'Ticket',
  Calculated: 'Calculado',
  Station: 'Estación',
  Zone: 'Zona',
  ClientSettings: 'Parámetro del cliente',
  Vehicle: 'Vehículo',
  CompanyDefault: 'Predeterminado de la empresa',
  Capture: 'Captura',
  PreviousLoad: 'Carga anterior',
  OtherLoad: 'Otra carga',
};

/** One value a control used, saved by the API with its origin so history never changes. */
export interface LoadCheckValue {
  name: string;
  value: number;
  unit: string;
  origin: LoadCheckValueOrigin;
}

export type AlertReviewStatus = 'Open' | 'Reviewed';

/** Why an alert was closed; only a confirmed deviation keeps counting as estimated loss. */
export type AlertReviewReason = 'ConfirmedDeviation' | 'Justified' | 'DataError';

export const ALERT_REVIEW_REASON_LABELS: Readonly<Record<AlertReviewReason, string>> = {
  ConfirmedDeviation: 'Desvío confirmado',
  Justified: 'Justificada',
  DataError: 'Error de datos',
};

export const ALERT_REVIEW_STATUS_LABELS: Readonly<Record<AlertReviewStatus, string>> = {
  Open: 'Abierta',
  Reviewed: 'Revisada',
};

export interface LoadCheck {
  id: string;
  control: LoadControl;
  result: LoadCheckResult;
  severity: LoadCheckSeverity | null;
  reason: string | null;
  formula: string | null;
  values: LoadCheckValue[];
  /** Only meaningful for an `Alert` result; the review never changes the saved result. */
  reviewStatus: AlertReviewStatus;
  reviewReason: AlertReviewReason | null;
  reviewNote: string | null;
  reviewedAt: string | null;
  reviewedBy: string | null;
  /** Whether this check is an alert of its own; an unauthorized load has a single reviewable one. */
  reviewable: boolean;
}

export interface FuelLoad {
  id: string;
  cardNumber: string | null;
  driverId: string | null;
  driverName: string | null;
  vehicleId: string | null;
  vehiclePlate: string | null;
  fuelStationId: string;
  fuelStationName: string;
  loadDate: string;
  loadTime: string;
  amount: number;
  pricePerLiter: number;
  liters: number;
  odometer: number | null;
  routeKm: number | null;
  ticketUuid: string | null;
  ticketAmount: number | null;
  hasTicket: boolean;
  faceMatch: boolean;
  gpsOnStation: boolean;
  odometerPhoto: boolean;
  loadLink: FuelLoadLink;
  evaluation: FuelLoadEvaluation;
  authorization: FuelLoadAuthorization;
  /** Amount cap computed by the API; null when it could not be evaluated. */
  amountCap: number | null;
  alertCount: number;
  checks: LoadCheck[];
  vehicleCorrected: boolean;
  /** Set when an unauthorized load was released by hand. */
  releasedAt: string | null;
  releasedBy: string | null;
  releaseReason: string | null;
}

export interface FuelLoadQuery {
  vehicleId?: string;
  onlyAlerts?: boolean;
  authorization?: FuelLoadAuthorization;
  page: number;
  pageSize: number;
}
