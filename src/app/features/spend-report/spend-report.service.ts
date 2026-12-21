import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { SpendGroupBy, SpendReport } from './spend-report.model';

const BASE_URL = '/api/reports/spend';

@Injectable({ providedIn: 'root' })
export class SpendReportService {
  private readonly http = inject(HttpClient);

  get(days: number, groupBy: SpendGroupBy): Observable<SpendReport> {
    return this.http.get<SpendReport>(BASE_URL, { params: this.params(days, groupBy) });
  }

  export(days: number, groupBy: SpendGroupBy): Observable<Blob> {
    return this.http.get(`${BASE_URL}/export`, {
      params: this.params(days, groupBy),
      responseType: 'blob',
    });
  }

  private params(days: number, groupBy: SpendGroupBy): HttpParams {
    return new HttpParams().set('days', days).set('groupBy', groupBy);
  }
}
