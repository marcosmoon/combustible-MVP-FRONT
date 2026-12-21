/** How an authorization control reacts: `Blocking` leaves the load unauthorized, `Informative` authorizes it with an alert. */
export type AuthorizationMode = 'Blocking' | 'Informative';

export const AUTHORIZATION_MODE_LABELS: Readonly<Record<AuthorizationMode, string>> = {
  Blocking: 'Bloqueante',
  Informative: 'Informativo',
};

export interface ClientSettings {
  clientId: string;
  clientName: string;
  performanceTolerancePercent: number;
  priceTolerancePercent: number;
  defaultKmPerDay: number;
  splittingWindowHours: number;
  restrictedHoursStart: number;
  restrictedHoursEnd: number;
  capMarginPercent: number;
  defaultDistanceKm: number;
  ticketDeadlineDays: number;
  ticketAmountTolerancePercent: number;
  identityMode: AuthorizationMode;
  amountCapMode: AuthorizationMode;
  gpsMode: AuthorizationMode;
  odometerPhotoMode: AuthorizationMode;
  allowTollRoads: boolean;
  fixedPricePerLiter: number | null;
  deviationMarginPercent: number;
  updatedAt: string | null;
  updatedBy: string | null;
}
