import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { ApiErrorNotice } from '../../../../shared/api-error-notice/api-error-notice';
import { DataTable } from '../../../../shared/ui/data-table/data-table';
import {
  TableAction,
  TableActionEvent,
  TableColumn,
} from '../../../../shared/ui/data-table/data-table.model';
import { PageHeader } from '../../../../shared/ui/page-header/page-header';
import { Pagination } from '../../../../shared/ui/pagination/pagination';
import { PagedResponse } from '../../../../shared/models/paged-response';
import { VehicleModel, VehicleModelOrigin, VehicleModelQuery } from '../vehicle-model.model';
import { VehicleModelsService } from '../vehicle-models.service';

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 300;

@Component({
  imports: [ApiErrorNotice, DataTable, PageHeader, Pagination, RouterLink],
  selector: 'app-vehicle-model-list',
  styleUrl: './vehicle-model-list.scss',
  templateUrl: './vehicle-model-list.html',
})
export class VehicleModelList {
  private readonly service = inject(VehicleModelsService);
  private readonly router = inject(Router);
  private readonly searchInput = new Subject<string>();

  protected readonly search = signal('');
  protected readonly origin = signal<VehicleModelOrigin | undefined>(undefined);
  protected readonly page = signal(1);

  protected readonly query = computed<VehicleModelQuery>(() => ({
    search: this.search() || undefined,
    origin: this.origin(),
    page: this.page(),
    pageSize: PAGE_SIZE,
  }));

  protected readonly models = rxResource({
    params: () => this.query(),
    stream: ({ params }) => this.service.list(params),
  });

  // Keeps the last successful page while the next request is loading.
  private readonly lastPage = linkedSignal<
    PagedResponse<VehicleModel> | undefined,
    PagedResponse<VehicleModel> | undefined
  >({
    source: () => (this.models.hasValue() ? this.models.value() : undefined),
    computation: (current, previous) => current ?? previous?.value,
  });
  protected readonly items = computed(() => this.lastPage()?.items ?? []);
  protected readonly total = computed(() => this.lastPage()?.total ?? 0);
  protected readonly failed = computed(() => this.models.error() !== undefined);

  protected readonly columns: TableColumn<VehicleModel>[] = [
    { id: 'brand', header: 'Marca', value: (m) => m.brand },
    { id: 'model', header: 'Modelo', value: (m) => m.model },
    { id: 'year', header: 'Año', value: (m) => m.year },
    { id: 'fuel', header: 'Combustible', value: (m) => m.fuelTypeName },
    {
      id: 'kmPerLiter',
      header: 'Rendimiento (km/l)',
      value: (m) => m.combinedKmPerLiter,
      format: 'number',
      align: 'end',
    },
    {
      id: 'tank',
      header: 'Tanque',
      value: (m) => m.tankLiters,
      format: 'liters',
      align: 'end',
    },
    { id: 'origin', header: 'Origen', value: (m) => (m.origin === 'Conuee' ? 'CONUEE' : 'Manual') },
  ];
  protected readonly actions: TableAction<VehicleModel>[] = [{ id: 'edit', label: 'Editar' }];
  protected readonly trackById = (model: VehicleModel): string => model.id;

  constructor() {
    this.searchInput
      .pipe(debounceTime(SEARCH_DEBOUNCE_MS), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((text) => {
        this.search.set(text.trim());
        this.page.set(1);
      });
  }

  protected onSearchInput(value: string): void {
    this.searchInput.next(value);
  }

  protected onOriginChange(value: string): void {
    this.origin.set(value === 'Conuee' || value === 'Manual' ? value : undefined);
    this.page.set(1);
  }

  protected onAction(event: TableActionEvent<VehicleModel>): void {
    if (event.actionId === 'edit') {
      void this.router.navigate(['/vehicle-reference/vehicle-models', event.row.id]);
    }
  }
}
