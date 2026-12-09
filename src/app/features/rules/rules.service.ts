import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ClientSettings } from '../../shared/models/client-settings.model';

@Injectable({ providedIn: 'root' })
export class RulesService {
  private readonly http = inject(HttpClient);

  getMySettings(): Observable<ClientSettings> {
    return this.http.get<ClientSettings>('/api/my/settings');
  }
}
