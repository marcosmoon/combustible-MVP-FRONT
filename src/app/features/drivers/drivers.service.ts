import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AvailableDriver,
  CreateDriverRequest,
  Driver,
  SetDriverAssignmentRequest,
} from './driver.model';

const BASE_URL = '/api/drivers';

@Injectable({ providedIn: 'root' })
export class DriversService {
  private readonly http = inject(HttpClient);

  list(): Observable<Driver[]> {
    return this.http.get<Driver[]>(BASE_URL);
  }

  listAvailable(): Observable<AvailableDriver[]> {
    return this.http.get<AvailableDriver[]>(`${BASE_URL}/available`);
  }

  get(id: string): Observable<Driver> {
    return this.http.get<Driver>(`${BASE_URL}/${id}`);
  }

  create(request: CreateDriverRequest): Observable<Driver> {
    return this.http.post<Driver>(BASE_URL, request);
  }

  setAssignment(id: string, request: SetDriverAssignmentRequest): Observable<Driver> {
    return this.http.put<Driver>(`${BASE_URL}/${id}/assignment`, request);
  }
}
