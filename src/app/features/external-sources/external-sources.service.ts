import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ExternalSource, PagedSyncErrors, SyncRun } from './external-source.model';

@Injectable({ providedIn: 'root' })
export class ExternalSourcesService {
  private readonly http = inject(HttpClient);

  list(): Observable<ExternalSource[]> {
    return this.http.get<ExternalSource[]>('/api/external-sources');
  }

  requestSync(code: string): Observable<SyncRun> {
    return this.http.post<SyncRun>(`/api/external-sources/${code}/sync`, null);
  }

  upload(code: string, file: File): Observable<SyncRun> {
    const body = new FormData();
    body.append('file', file);
    return this.http.post<SyncRun>(`/api/external-sources/${code}/uploads`, body);
  }

  getRun(code: string, id: string): Observable<SyncRun> {
    return this.http.get<SyncRun>(`/api/external-sources/${code}/runs/${id}`);
  }

  listErrors(code: string, runId: string, page = 1, pageSize = 50): Observable<PagedSyncErrors> {
    return this.http.get<PagedSyncErrors>(`/api/external-sources/${code}/runs/${runId}/errors`, {
      params: { page, pageSize },
    });
  }
}
