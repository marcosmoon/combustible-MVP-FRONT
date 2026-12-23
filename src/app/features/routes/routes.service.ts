import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PagedResponse } from '../../shared/models/paged-response';
import {
  FleetRoute,
  MapConfig,
  RouteLeg,
  RoutePreview,
  RoutePreviewRequest,
  RouteQuery,
  SaveRouteRequest,
  SetRouteStatusRequest,
} from './route.model';

const BASE_URL = '/api/routes';

@Injectable({ providedIn: 'root' })
export class RoutesService {
  private readonly http = inject(HttpClient);

  list(query: RouteQuery): Observable<PagedResponse<FleetRoute>> {
    let params = new HttpParams().set('page', query.page).set('pageSize', query.pageSize);
    if (query.search) {
      params = params.set('search', query.search);
    }
    return this.http.get<PagedResponse<FleetRoute>>(BASE_URL, { params });
  }

  get(id: string): Observable<FleetRoute> {
    return this.http.get<FleetRoute>(`${BASE_URL}/${id}`);
  }

  mapConfig(): Observable<MapConfig> {
    return this.http.get<MapConfig>(`${BASE_URL}/map-config`);
  }

  sortStops(originId: string, stopIds: string[]): Observable<{ stopIds: string[] }> {
    return this.http.post<{ stopIds: string[] }>(`${BASE_URL}/sort-stops`, { originId, stopIds });
  }

  alternatives(originId: string, destinationId: string): Observable<RouteLeg[]> {
    return this.http.post<RouteLeg[]>(`${BASE_URL}/alternatives`, { originId, destinationId });
  }

  preview(request: RoutePreviewRequest): Observable<RoutePreview> {
    return this.http.post<RoutePreview>(`${BASE_URL}/preview`, request);
  }

  create(request: SaveRouteRequest): Observable<FleetRoute> {
    return this.http.post<FleetRoute>(BASE_URL, request);
  }

  update(id: string, request: SaveRouteRequest): Observable<FleetRoute> {
    return this.http.put<FleetRoute>(`${BASE_URL}/${id}`, request);
  }

  setStatus(id: string, request: SetRouteStatusRequest): Observable<FleetRoute> {
    return this.http.put<FleetRoute>(`${BASE_URL}/${id}/status`, request);
  }
}
