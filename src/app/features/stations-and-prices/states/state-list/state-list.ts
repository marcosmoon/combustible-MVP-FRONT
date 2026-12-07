import { Component, inject, signal } from '@angular/core';
import { ApiErrorNotice } from '../../../../shared/api-error-notice/api-error-notice';
import { State } from '../state.model';
import { StatesService } from '../states.service';

@Component({
  imports: [ApiErrorNotice],
  selector: 'app-state-list',
  styleUrl: './state-list.scss',
  templateUrl: './state-list.html',
})
export class StateList {
  private readonly statesService = inject(StatesService);

  protected readonly states = signal<State[]>([]);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);

  constructor() {
    this.statesService.list().subscribe({
      next: (states) => {
        this.states.set(states);
        this.loading.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }
}
