import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { State } from './state.model';

@Injectable({ providedIn: 'root' })
export class StatesService {
  private readonly http = inject(HttpClient);

  list(): Observable<State[]> {
    return this.http.get<State[]>('/api/states');
  }
}
