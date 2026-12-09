import { Component, computed, inject, linkedSignal, output, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { PagedResponse } from '../../../shared/models/paged-response';
import { DataTable } from '../../../shared/ui/data-table/data-table';
import {
  TableAction,
  TableActionEvent,
  TableColumn,
} from '../../../shared/ui/data-table/data-table.model';
import { Pagination } from '../../../shared/ui/pagination/pagination';
import {
  VehicleModel,
  VehicleModelQuery,
} from '../../vehicle-reference/vehicle-models/vehicle-model.model';
import { VehicleModelsService } from '../../vehicle-reference/vehicle-models/vehicle-models.service';

const PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 300;

@Component({
  imports: [ApiErrorNotice, DataTable, Pagination],
  selector: 'app-vehicle-model-picker',
  styleUrl: './vehicle-model-picker.scss',
  templateUrl: './vehicle-model-picker.html',
})
export class VehicleModelPicker {
  private readonly service = inject(VehicleModelsService);
  private readonly searchInput = new Subject<string>();

  readonly picked = output<VehicleModel>();

  protected readonly search = signal('');
  protected readonly page = signal(1);
  protected readonly query = computed<VehicleModelQuery>(() => ({
    search: this.search() || undefined,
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
  ];
  protected readonly actions: TableAction<VehicleModel>[] = [{ id: 'pick', label: 'Elegir' }];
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

  protected onAction(event: TableActionEvent<VehicleModel>): void {
    if (event.actionId === 'pick') {
      this.picked.emit(event.row);
    }
  }
}
