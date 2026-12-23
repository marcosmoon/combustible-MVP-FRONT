export type RouteDataSource = 'Manual' | 'Provider' | 'Unknown';

export interface RouteStop {
  locationId: string;
  locationName: string;
  overnight: boolean;
}

export interface RouteLeg {
  fromName: string;
  toName: string;
  distanceKm: number;
  minutes: number;
  /** Null when there is a toll of unknown price. */
  tollAmount: number | null;
  tollSource: RouteDataSource;
  /** Encoded line of the leg, only in previews. */
  polyline?: string | null;
}

export interface FleetRoute {
  id: string;
  name: string;
  originId: string;
  originName: string;
  destinationId: string;
  destinationName: string;
  distanceKm: number;
  estimatedMinutes: number | null;
  active: boolean;
  distanceSource: RouteDataSource;
  tollAmount: number | null;
  calculatedAt: string | null;
  stops: RouteStop[];
  legs: RouteLeg[];
}

export interface MapConfig {
  browserKey: string | null;
}

export interface RouteQuery {
  search?: string;
  page: number;
  pageSize: number;
}

export interface RouteStopRequest {
  locationId: string;
  overnight: boolean;
}

export interface SaveRouteRequest {
  name: string | null;
  originId: string;
  destinationId: string;
  distanceKm: number | null;
  estimatedMinutes: number | null;
  stops?: RouteStopRequest[];
  calculate?: boolean;
  legTolls?: (number | null)[];
  /** Length of the way chosen for each leg; null is the default one. */
  legDistancesKm?: (number | null)[];
}

export interface SetRouteStatusRequest {
  active: boolean;
}

export interface RoutePreviewRequest {
  originId: string;
  destinationId: string;
  stops: RouteStopRequest[];
  vehicleId: string | null;
  legDistancesKm?: (number | null)[];
}

export interface FuelEstimate {
  kmPerLiter: number;
  liters: number;
  pricePerLiter: number | null;
  priceOrigin: 'CompanyFixed' | 'Zone' | null;
  fuelCost: number | null;
}

export interface RoutePreview {
  distanceKm: number;
  minutes: number;
  tollAmount: number | null;
  legs: RouteLeg[];
  fuel: FuelEstimate | null;
  stations: RouteStation[];
}

/** Gas station next to the route; `km` is measured from its start. */
export interface RouteStation {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  km: number;
  price: number | null;
}
