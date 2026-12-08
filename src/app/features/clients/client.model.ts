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
