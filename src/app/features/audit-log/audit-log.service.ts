import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PagedResponse } from '../../shared/models/paged-response';
import { AuditEntry, AuditLogQuery } from './audit-log.model';

const BASE_URL = '/api/audit-log';

@Injectable({ providedIn: 'root' })
export class AuditLogService {
  private readonly http = inject(HttpClient);

  list(query: AuditLogQuery): Observable<PagedResponse<AuditEntry>> {
    let params = new HttpParams().set('page', query.page).set('pageSize', query.pageSize);
    for (const key of ['companyId', 'entityType', 'userName', 'from', 'to'] as const) {
      const value = query[key];
      if (value) {
        params = params.set(key, value);
      }
    }
    return this.http.get<PagedResponse<AuditEntry>>(BASE_URL, { params });
  }
}
