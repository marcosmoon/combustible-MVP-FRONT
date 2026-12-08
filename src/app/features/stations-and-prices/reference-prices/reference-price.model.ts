export type ReferencePriceOrigin = 'CneCalculated';

export interface ReferencePrice {
  id: string;
  stateId: string;
  stateName: string;
  fuelTypeId: string;
  fuelTypeName: string;
  cutoffDate: string;
  price: number;
  origin: ReferencePriceOrigin;
  stationCount: number;
}

export interface ReferencePriceQuery {
  stateId?: string;
  fuelTypeId?: string;
  page: number;
  pageSize: number;
}

export interface Paged<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}
