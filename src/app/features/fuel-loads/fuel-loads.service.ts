import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CaptureFuelLoadRequest, FuelLoad } from './fuel-load.model';

const BASE_URL = '/api/fuel-loads';

@Injectable({ providedIn: 'root' })
export class FuelLoadsService {
  private readonly http = inject(HttpClient);

  create(request: CaptureFuelLoadRequest): Observable<FuelLoad> {
    return this.http.post<FuelLoad>(BASE_URL, request);
  }
}
