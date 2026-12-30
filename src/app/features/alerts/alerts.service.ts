import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { PagedResponse } from '../../shared/models/paged-response';
import { AlertItem, AlertQuery, ReviewAlertRequest } from './alert.model';

const BASE_URL = '/api/alerts';

@Injectable({ providedIn: 'root' })
export class AlertsService {
  private readonly http = inject(HttpClient);
  private readonly changes = signal(0);

  /** Grows with every review or reopen, so the counters elsewhere on screen reload. */
  readonly revision = this.changes.asReadonly();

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

  /** The CSV of the same list, with the filters of the screen and without paging. */
  export(query: AlertQuery): Observable<Blob> {
    let params = new HttpParams();
    for (const key of ['status', 'severity', 'vehicleId', 'from', 'to'] as const) {
      const value = query[key];
      if (value) {
        params = params.set(key, value);
      }
    }
    return this.http.get(`${BASE_URL}/export`, { params, responseType: 'blob' });
  }

  review(checkId: string, request: ReviewAlertRequest): Observable<AlertItem> {
    return this.http
      .put<AlertItem>(`${BASE_URL}/${checkId}/review`, request)
      .pipe(tap(() => this.changes.update((n) => n + 1)));
  }

  reopen(checkId: string): Observable<AlertItem> {
    return this.http
      .put<AlertItem>(`${BASE_URL}/${checkId}/reopen`, null)
      .pipe(tap(() => this.changes.update((n) => n + 1)));
  }
}
