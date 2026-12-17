export interface Location {
  id: string;
  name: string;
  state: string | null;
  municipality: string | null;
  address: string | null;
  active: boolean;
}

export interface LocationQuery {
  search?: string;
  activeOnly?: boolean;
  page: number;
  pageSize: number;
}

export interface SaveLocationRequest {
  name: string;
  state: string | null;
  municipality: string | null;
  address: string | null;
}

export interface SetLocationStatusRequest {
  active: boolean;
}

export const LOCATION_FIELDS = ['name', 'state', 'municipality', 'address'] as const;
export const MAX_LOCATION_NAME_LENGTH = 150;
export const MAX_LOCATION_AREA_LENGTH = 100;
export const MAX_LOCATION_ADDRESS_LENGTH = 250;
