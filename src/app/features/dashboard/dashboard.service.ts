import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Dashboard } from './dashboard.model';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);

  get(days: number): Observable<Dashboard> {
    return this.http.get<Dashboard>('/api/dashboard', {
      params: new HttpParams().set('days', days),
    });
  }

  exportLoss(days: number): Observable<Blob> {
    return this.http.get('/api/dashboard/loss/export', {
      params: new HttpParams().set('days', days),
      responseType: 'blob',
    });
  }
}
