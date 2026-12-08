import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  FuelPrice,
  FuelPriceAtDate,
  FuelStation,
  FuelType,
  ManualStationRequest,
  Paged,
  PriceHistoryQuery,
  StationQuery,
} from './station.model';

const BASE_URL = '/api/fuel-stations';

@Injectable({ providedIn: 'root' })
export class StationsService {
  private readonly http = inject(HttpClient);

  list(query: StationQuery): Observable<Paged<FuelStation>> {
    let params = new HttpParams().set('page', query.page).set('pageSize', query.pageSize);
    if (query.search) {
      params = params.set('search', query.search);
    }
    if (query.withoutZone) {
      params = params.set('withoutZone', true);
    }
    return this.http.get<Paged<FuelStation>>(BASE_URL, { params });
  }

  get(id: string): Observable<FuelStation> {
    return this.http.get<FuelStation>(`${BASE_URL}/${id}`);
  }

  create(request: ManualStationRequest): Observable<FuelStation> {
    return this.http.post<FuelStation>(BASE_URL, request);
  }

  fuelTypes(): Observable<FuelType[]> {
    return this.http.get<FuelType[]>('/api/fuel-types');
  }

  priceHistory(id: string, query: PriceHistoryQuery): Observable<Paged<FuelPrice>> {
    let params = new HttpParams().set('page', query.page).set('pageSize', query.pageSize);
    if (query.fuelTypeId) {
      params = params.set('fuelTypeId', query.fuelTypeId);
    }
    return this.http.get<Paged<FuelPrice>>(`${BASE_URL}/${id}/prices`, { params });
  }

  pricesAt(id: string, date: string): Observable<FuelPriceAtDate[]> {
    return this.http.get<FuelPriceAtDate[]>(`${BASE_URL}/${id}/prices/at`, { params: { date } });
  }
}
