import { Component, inject, signal } from '@angular/core';
import { ApiErrorNotice } from '../../../../shared/api-error-notice/api-error-notice';
import { DataTable } from '../../../../shared/ui/data-table/data-table';
import { TableColumn } from '../../../../shared/ui/data-table/data-table.model';
import { PageHeader } from '../../../../shared/ui/page-header/page-header';
import { State } from '../state.model';
import { StatesService } from '../states.service';

@Component({
  imports: [ApiErrorNotice, DataTable, PageHeader],
  selector: 'app-state-list',
  styleUrl: './state-list.scss',
  templateUrl: './state-list.html',
})
export class StateList {
  private readonly statesService = inject(StatesService);

  protected readonly columns: TableColumn<State>[] = [
    { id: 'cveEnt', header: 'Clave INEGI', value: (state) => state.cveEnt },
    { id: 'name', header: 'Nombre', value: (state) => state.name },
  ];
  protected readonly trackById = (state: State): string => state.id;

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
