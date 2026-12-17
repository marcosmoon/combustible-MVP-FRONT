import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PagedResponse } from '../../shared/models/paged-response';
import { AlertItem, AlertQuery, ReviewAlertRequest } from './alert.model';

const BASE_URL = '/api/alerts';

@Injectable({ providedIn: 'root' })
export class AlertsService {
  private readonly http = inject(HttpClient);

  list(query: AlertQuery): Observable<PagedResponse<AlertItem>> {
    let params = new HttpParams().set('page', query.page).set('pageSize', query.pageSize);
    if (query.status) {
      params = params.set('status', query.status);
    }
    if (query.severity) {
      params = params.set('severity', query.severity);
    }
    if (query.vehicleId) {
      params = params.set('vehicleId', query.vehicleId);
    }
    if (query.from) {
      params = params.set('from', query.from);
    }
    if (query.to) {
      params = params.set('to', query.to);
    }
    return this.http.get<PagedResponse<AlertItem>>(BASE_URL, { params });
  }

  review(checkId: string, request: ReviewAlertRequest): Observable<AlertItem> {
    return this.http.put<AlertItem>(`${BASE_URL}/${checkId}/review`, request);
  }

  reopen(checkId: string): Observable<AlertItem> {
    return this.http.put<AlertItem>(`${BASE_URL}/${checkId}/reopen`, null);
  }
}
