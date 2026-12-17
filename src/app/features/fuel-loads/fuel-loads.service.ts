import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PagedResponse } from '../../shared/models/paged-response';
import { CaptureFuelLoadRequest, FuelLoad, FuelLoadQuery } from './fuel-load.model';

const BASE_URL = '/api/fuel-loads';

@Injectable({ providedIn: 'root' })
export class FuelLoadsService {
  private readonly http = inject(HttpClient);

  list(query: FuelLoadQuery): Observable<PagedResponse<FuelLoad>> {
    let params = new HttpParams().set('page', query.page).set('pageSize', query.pageSize);
    if (query.vehicleId) {
      params = params.set('vehicleId', query.vehicleId);
    }
    if (query.onlyAlerts) {
      params = params.set('onlyAlerts', true);
    }
    if (query.authorization) {
      params = params.set('authorization', query.authorization);
    }
    return this.http.get<PagedResponse<FuelLoad>>(BASE_URL, { params });
  }

  create(request: CaptureFuelLoadRequest): Observable<FuelLoad> {
    return this.http.post<FuelLoad>(BASE_URL, request);
  }

  /** Same body and response as `create`, but nothing is saved. */
  preview(request: CaptureFuelLoadRequest): Observable<FuelLoad> {
    return this.http.post<FuelLoad>(`${BASE_URL}/preview`, request);
  }
}
