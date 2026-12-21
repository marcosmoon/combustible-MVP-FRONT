import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PagedResponse } from '../../shared/models/paged-response';
import {
  ImportTripRow,
  ImportTripsResult,
  SaveTripRequest,
  SetOdometerRequest,
  Trip,
  TripQuery,
  Week,
} from './trip.model';

const BASE_URL = '/api/assignments';

@Injectable({ providedIn: 'root' })
export class TripsService {
  private readonly http = inject(HttpClient);

  list(query: TripQuery): Observable<PagedResponse<Trip>> {
    let params = new HttpParams().set('page', query.page).set('pageSize', query.pageSize);
    for (const key of ['from', 'to', 'driverId', 'vehicleId'] as const) {
      const value = query[key];
      if (value) {
        params = params.set(key, value);
      }
    }
    return this.http.get<PagedResponse<Trip>>(BASE_URL, { params });
  }

  create(request: SaveTripRequest): Observable<Trip> {
    return this.http.post<Trip>(BASE_URL, request);
  }

  update(id: string, request: SaveTripRequest): Observable<Trip> {
    return this.http.put<Trip>(`${BASE_URL}/${id}`, request);
  }

  week(date: string): Observable<Week> {
    return this.http.get<Week>(`${BASE_URL}/week`, { params: { date } });
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${BASE_URL}/${id}`);
  }

  import(rows: ImportTripRow[]): Observable<ImportTripsResult> {
    return this.http.post<ImportTripsResult>(`${BASE_URL}/batch`, { rows });
  }

  setOdometer(id: string, request: SetOdometerRequest): Observable<Trip> {
    return this.http.put<Trip>(`${BASE_URL}/${id}/odometer`, request);
  }
}
