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
}

export interface RouteQuery {
  search?: string;
  page: number;
  pageSize: number;
}

export interface SaveRouteRequest {
  name: string | null;
  originId: string;
  destinationId: string;
  distanceKm: number;
  estimatedMinutes: number | null;
}

export interface SetRouteStatusRequest {
  active: boolean;
}
