import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PagedResponse } from '../../shared/models/paged-response';
import {
  Location,
  LocationQuery,
  PlaceCandidate,
  SaveLocationRequest,
  SetLocationStatusRequest,
} from './location.model';

const BASE_URL = '/api/locations';

@Injectable({ providedIn: 'root' })
export class LocationsService {
  private readonly http = inject(HttpClient);

  list(query: LocationQuery): Observable<PagedResponse<Location>> {
    let params = new HttpParams().set('page', query.page).set('pageSize', query.pageSize);
    if (query.search) {
      params = params.set('search', query.search);
    }
    if (query.activeOnly) {
      params = params.set('activeOnly', true);
    }
    return this.http.get<PagedResponse<Location>>(BASE_URL, { params });
  }

  states(): Observable<string[]> {
    return this.http.get<string[]>(`${BASE_URL}/states`);
  }

  search(query: string): Observable<PlaceCandidate[]> {
    return this.http.get<PlaceCandidate[]>(`${BASE_URL}/search`, {
      params: new HttpParams().set('query', query),
    });
  }

  get(id: string): Observable<Location> {
    return this.http.get<Location>(`${BASE_URL}/${id}`);
  }

  create(request: SaveLocationRequest): Observable<Location> {
    return this.http.post<Location>(BASE_URL, request);
  }

  /** Reuses the location of a searched place or creates it. */
  fromPlace(request: SaveLocationRequest): Observable<Location> {
    return this.http.post<Location>(`${BASE_URL}/from-place`, request);
  }

  update(id: string, request: SaveLocationRequest): Observable<Location> {
    return this.http.put<Location>(`${BASE_URL}/${id}`, request);
  }

  setStatus(id: string, request: SetLocationStatusRequest): Observable<Location> {
    return this.http.put<Location>(`${BASE_URL}/${id}/status`, request);
  }
}
