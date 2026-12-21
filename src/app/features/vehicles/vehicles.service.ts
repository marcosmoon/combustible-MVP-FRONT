import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PagedResponse } from '../../shared/models/paged-response';
import {
  CreateVehicleRequest,
  ImportVehicleRow,
  ImportVehiclesResult,
  SetVehicleStatusRequest,
  UpdateVehicleRequest,
  Vehicle,
  VehiclePerformance,
  VehicleQuery,
} from './vehicle.model';

const BASE_URL = '/api/vehicles';

@Injectable({ providedIn: 'root' })
export class VehiclesService {
  private readonly http = inject(HttpClient);

  list(query: VehicleQuery): Observable<PagedResponse<Vehicle>> {
    let params = new HttpParams().set('page', query.page).set('pageSize', query.pageSize);
    if (query.search) {
      params = params.set('search', query.search);
    }
    return this.http.get<PagedResponse<Vehicle>>(BASE_URL, { params });
  }

  performance(days: number): Observable<VehiclePerformance> {
    return this.http.get<VehiclePerformance>(`${BASE_URL}/performance`, {
      params: new HttpParams().set('days', days),
    });
  }

  exportPerformance(days: number): Observable<Blob> {
    return this.http.get(`${BASE_URL}/performance/export`, {
      params: new HttpParams().set('days', days),
      responseType: 'blob',
    });
  }

  get(id: string): Observable<Vehicle> {
    return this.http.get<Vehicle>(`${BASE_URL}/${id}`);
  }

  /** `apply: false` validates the whole file and answers what would happen without saving. */
  import(rows: ImportVehicleRow[], apply: boolean): Observable<ImportVehiclesResult> {
    return this.http.post<ImportVehiclesResult>(`${BASE_URL}/batch`, { rows, apply });
  }

  create(request: CreateVehicleRequest): Observable<Vehicle> {
    return this.http.post<Vehicle>(BASE_URL, request);
  }

  update(id: string, request: UpdateVehicleRequest): Observable<Vehicle> {
    return this.http.put<Vehicle>(`${BASE_URL}/${id}`, request);
  }

  setStatus(id: string, request: SetVehicleStatusRequest): Observable<Vehicle> {
    return this.http.put<Vehicle>(`${BASE_URL}/${id}/status`, request);
  }
}
