export type StationOrigin = 'Cne' | 'Manual';

export interface FuelStation {
  id: string;
  placeId: string | null;
  creId: string | null;
  name: string;
  latitude: number | null;
  longitude: number | null;
  origin: StationOrigin;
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
  page: number;
  pageSize: number;
}

export interface PriceHistoryQuery {
  fuelTypeId?: string;
  page: number;
  pageSize: number;
}
