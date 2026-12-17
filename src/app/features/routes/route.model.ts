export interface FleetRoute {
  id: string;
  name: string;
  origin: string;
  destination: string;
  distanceKm: number;
  active: boolean;
}

export interface RouteQuery {
  search?: string;
  page: number;
  pageSize: number;
}

export interface SaveRouteRequest {
  name: string;
  origin: string;
  destination: string;
  distanceKm: number;
}

export interface SetRouteStatusRequest {
  active: boolean;
}
