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
}
