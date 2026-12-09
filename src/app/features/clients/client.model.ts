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

export interface ClientSettings {
  clientId: string;
  clientName: string;
  performanceTolerancePercent: number;
  priceTolerancePercent: number;
  defaultKmPerDay: number;
  updatedAt: string | null;
  updatedBy: string | null;
}

export interface UpdateClientSettingsRequest {
  performanceTolerancePercent: number | null;
  priceTolerancePercent: number | null;
  defaultKmPerDay: number | null;
}
