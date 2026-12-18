import { AuthorizationMode } from '../../shared/models/client-settings.model';

export interface Client {
  id: string;
  externalId: string;
  name: string;
  activatedAt: string;
}

export interface AvailableCompany {
  externalId: string;
  name: string;
  rfc: string | null;
}

export interface ActivateClientRequest {
  externalId: string;
}

export interface UpdateClientSettingsRequest {
  performanceTolerancePercent: number | null;
  priceTolerancePercent: number | null;
  defaultKmPerDay: number | null;
  splittingWindowHours: number | null;
  restrictedHoursStart: number | null;
  restrictedHoursEnd: number | null;
  capMarginPercent: number | null;
  defaultDistanceKm: number | null;
  allowTollRoads?: boolean;
  fixedPricePerLiter?: number | null;
  deviationMarginPercent?: number | null;
  ticketDeadlineDays: number | null;
  ticketAmountTolerancePercent: number | null;
  identityMode: AuthorizationMode;
  amountCapMode: AuthorizationMode;
  gpsMode: AuthorizationMode;
  odometerPhotoMode: AuthorizationMode;
}

export interface CompanyUser {
  id: string;
  email: string;
  name: string;
  createdAt: string;
  createdBy: string;
}

export interface CreateCompanyUserRequest {
  email: string;
  firstName: string;
  lastName: string;
}

/** `temporaryPassword` is returned only once; it is never stored. */
export interface CreatedCompanyUser {
  id: string;
  email: string;
  name: string;
  temporaryPassword: string;
}
