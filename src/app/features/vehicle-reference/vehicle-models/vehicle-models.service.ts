import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PagedResponse } from '../../../shared/models/paged-response';
import {
  CreateFromConueeRequest,
  FuelType,
  VehicleModel,
  VehicleModelQuery,
  VehicleModelRequest,
} from './vehicle-model.model';

const BASE_URL = '/api/vehicle-models';

@Injectable({ providedIn: 'root' })
export class VehicleModelsService {
  private readonly http = inject(HttpClient);

  fuelTypes(): Observable<FuelType[]> {
    return this.http.get<FuelType[]>('/api/fuel-types');
  }

  list(query: VehicleModelQuery): Observable<PagedResponse<VehicleModel>> {
    let params = new HttpParams().set('page', query.page).set('pageSize', query.pageSize);
    if (query.search) {
      params = params.set('search', query.search);
    }
    if (query.origin) {
      params = params.set('origin', query.origin);
    }
    return this.http.get<PagedResponse<VehicleModel>>(BASE_URL, { params });
  }

  get(id: string): Observable<VehicleModel> {
    return this.http.get<VehicleModel>(`${BASE_URL}/${id}`);
  }

  createFromConuee(request: CreateFromConueeRequest): Observable<VehicleModel> {
    return this.http.post<VehicleModel>(`${BASE_URL}/from-conuee`, request);
  }

  createManual(request: VehicleModelRequest): Observable<VehicleModel> {
    return this.http.post<VehicleModel>(BASE_URL, request);
  }

  update(id: string, request: VehicleModelRequest): Observable<VehicleModel> {
    return this.http.put<VehicleModel>(`${BASE_URL}/${id}`, request);
  }
}
