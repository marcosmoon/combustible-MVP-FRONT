import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PagedResponse } from '../../shared/models/paged-response';
import {
  AttachTicketRequest,
  CaptureFuelLoadRequest,
  FuelLoad,
  FuelLoadQuery,
  ImportFuelLoadRow,
  ImportFuelLoadsResponse,
} from './fuel-load.model';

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

  /** The CSV of the same list, with the filters of the screen and without paging. */
  export(query: FuelLoadQuery): Observable<Blob> {
    let params = new HttpParams();
    if (query.vehicleId) {
      params = params.set('vehicleId', query.vehicleId);
    }
    if (query.onlyAlerts) {
      params = params.set('onlyAlerts', true);
    }
    if (query.authorization) {
      params = params.set('authorization', query.authorization);
    }
    return this.http.get(`${BASE_URL}/export`, { params, responseType: 'blob' });
  }

  get(id: string): Observable<FuelLoad> {
    return this.http.get<FuelLoad>(`${BASE_URL}/${id}`);
  }

  create(request: CaptureFuelLoadRequest): Observable<FuelLoad> {
    return this.http.post<FuelLoad>(BASE_URL, request);
  }

  /** Attaches the CFDI to a load without ticket; returns the load with its checks re-evaluated. */
  attachTicket(id: string, request: AttachTicketRequest): Observable<FuelLoad> {
    return this.http.put<FuelLoad>(`${BASE_URL}/${id}/ticket`, request);
  }

  /** Moves a load to another vehicle; returns it with its checks re-evaluated. */
  correctVehicle(id: string, vehicleId: string): Observable<FuelLoad> {
    return this.http.put<FuelLoad>(`${BASE_URL}/${id}/vehicle`, { vehicleId });
  }

  /** Authorizes an unauthorized load by hand; returns it already reconciled. */
  release(id: string, reason: string): Observable<FuelLoad> {
    return this.http.put<FuelLoad>(`${BASE_URL}/${id}/release`, { reason });
  }

  /** Imports up to 500 loads in one request; the API reports rejected rows and skipped duplicates. */
  importLoads(rows: ImportFuelLoadRow[]): Observable<ImportFuelLoadsResponse> {
    return this.http.post<ImportFuelLoadsResponse>(`${BASE_URL}/batch`, { rows });
  }

  /** Same body and response as `create`, but nothing is saved. */
  preview(request: CaptureFuelLoadRequest): Observable<FuelLoad> {
    return this.http.post<FuelLoad>(`${BASE_URL}/preview`, request);
  }
}
