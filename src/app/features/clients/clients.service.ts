import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ActivateClientRequest, AvailableCompany, Client } from './client.model';

const BASE_URL = '/api/clients';

@Injectable({ providedIn: 'root' })
export class ClientsService {
  private readonly http = inject(HttpClient);

  list(): Observable<Client[]> {
    return this.http.get<Client[]>(BASE_URL);
  }

  listAvailable(): Observable<AvailableCompany[]> {
    return this.http.get<AvailableCompany[]>(`${BASE_URL}/available`);
  }

  activate(request: ActivateClientRequest): Observable<Client> {
    return this.http.post<Client>(BASE_URL, request);
  }
}
