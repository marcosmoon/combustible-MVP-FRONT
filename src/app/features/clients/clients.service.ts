import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ClientSettings } from '../../shared/models/client-settings.model';
import {
  ActivateClientRequest,
  AvailableCompany,
  Client,
  CompanyUser,
  CreateCompanyUserRequest,
  CreatedCompanyUser,
  UpdateClientSettingsRequest,
} from './client.model';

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

  getSettings(clientId: string): Observable<ClientSettings> {
    return this.http.get<ClientSettings>(`${BASE_URL}/${clientId}/settings`);
  }

  updateSettings(
    clientId: string,
    request: UpdateClientSettingsRequest,
  ): Observable<ClientSettings> {
    return this.http.put<ClientSettings>(`${BASE_URL}/${clientId}/settings`, request);
  }

  listUsers(clientId: string): Observable<CompanyUser[]> {
    return this.http.get<CompanyUser[]>(`${BASE_URL}/${clientId}/users`);
  }

  createUser(clientId: string, request: CreateCompanyUserRequest): Observable<CreatedCompanyUser> {
    return this.http.post<CreatedCompanyUser>(`${BASE_URL}/${clientId}/users`, request);
  }

  removeUser(clientId: string, userId: string): Observable<void> {
    return this.http.delete<void>(`${BASE_URL}/${clientId}/users/${userId}`);
  }
}
