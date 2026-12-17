import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  CreateReportPeriodRequest,
  ReportPeriod,
  ReportPeriodScope,
  UpdateReportPeriodRequest,
} from './report-period.model';

const BASE_URL = '/api/report-periods';

@Injectable({ providedIn: 'root' })
export class ReportPeriodsService {
  private readonly http = inject(HttpClient);

  list(scope: ReportPeriodScope): Observable<ReportPeriod[]> {
    return this.http.get<ReportPeriod[]>(BASE_URL, {
      params: new HttpParams().set('scope', scope),
    });
  }

  create(request: CreateReportPeriodRequest): Observable<ReportPeriod> {
    return this.http.post<ReportPeriod>(BASE_URL, request);
  }

  update(id: string, request: UpdateReportPeriodRequest): Observable<ReportPeriod> {
    return this.http.put<ReportPeriod>(`${BASE_URL}/${id}`, request);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${BASE_URL}/${id}`);
  }
}
