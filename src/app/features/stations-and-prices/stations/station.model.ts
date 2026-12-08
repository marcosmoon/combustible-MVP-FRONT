export type StationOrigin = 'Cne' | 'Manual';

export const STATION_ORIGIN_LABELS: Record<StationOrigin, string> = {
  Cne: 'CNE',
  Manual: 'Manual',
};

export interface FuelStation {
  id: string;
  placeId: string | null;
  creId: string | null;
  name: string;
  latitude: number | null;
  longitude: number | null;
  stateId: string | null;
  stateName: string | null;
  municipalityId: string | null;
  municipalityName: string | null;
  zoneName: string | null;
  origin: StationOrigin;
}

export interface ManualStationRequest {
  name: string;
  stateId: string;
  creId: string | null;
  latitude: number | null;
  longitude: number | null;
}

export interface FuelType {
  id: string;
  name: string;
}

export interface FuelPrice {
  id: string;
  fuelTypeId: string;
  fuelTypeName: string;
  price: number;
  effectiveAt: string;
}

export interface FuelPriceAtDate {
  fuelTypeId: string;
  fuelTypeName: string;
  price: number | null;
  effectiveAt: string | null;
}

export interface Paged<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export interface StationQuery {
  search?: string;
  withoutZone?: boolean;
  page: number;
  pageSize: number;
}

export interface PriceHistoryQuery {
  fuelTypeId?: string;
  page: number;
  pageSize: number;
}
