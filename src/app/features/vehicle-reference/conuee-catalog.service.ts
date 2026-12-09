import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PagedResponse } from '../../shared/models/paged-response';
import { CatalogItem, CatalogQuery, CatalogVersion } from './conuee-catalog.model';

@Injectable({ providedIn: 'root' })
export class ConueeCatalogService {
  private readonly http = inject(HttpClient);

  versions(): Observable<CatalogVersion[]> {
    return this.http.get<CatalogVersion[]>('/api/conuee-catalog/versions');
  }

  list(query: CatalogQuery): Observable<PagedResponse<CatalogItem>> {
    let params = new HttpParams().set('page', query.page).set('pageSize', query.pageSize);
    if (query.year !== undefined) {
      params = params.set('year', query.year);
    }
    if (query.versionId) {
      params = params.set('versionId', query.versionId);
    }
    if (query.search) {
      params = params.set('search', query.search);
    }
    if (query.applicable !== undefined) {
      params = params.set('applicable', query.applicable);
    }
    return this.http.get<PagedResponse<CatalogItem>>('/api/conuee-catalog', { params });
  }
}
