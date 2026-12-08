import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Paged, ReferencePrice, ReferencePriceQuery } from './reference-price.model';

const BASE_URL = '/api/reference-prices';

@Injectable({ providedIn: 'root' })
export class ReferencePricesService {
  private readonly http = inject(HttpClient);

  list(query: ReferencePriceQuery): Observable<Paged<ReferencePrice>> {
    let params = new HttpParams().set('page', query.page).set('pageSize', query.pageSize);
    if (query.stateId) {
      params = params.set('stateId', query.stateId);
    }
    if (query.fuelTypeId) {
      params = params.set('fuelTypeId', query.fuelTypeId);
    }
    return this.http.get<Paged<ReferencePrice>>(BASE_URL, { params });
  }
}
