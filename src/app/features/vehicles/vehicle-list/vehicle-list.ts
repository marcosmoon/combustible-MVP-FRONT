import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { SelectedCompanyService } from '../../../core/selected-company/selected-company.service';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { PagedResponse } from '../../../shared/models/paged-response';
import { DataTable } from '../../../shared/ui/data-table/data-table';
import {
  TableAction,
  TableActionEvent,
  TableColumn,
} from '../../../shared/ui/data-table/data-table.model';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { Pagination } from '../../../shared/ui/pagination/pagination';
import { Vehicle, VehicleQuery, sourceLabel } from '../vehicle.model';
import { VehiclesService } from '../vehicles.service';

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 300;

@Component({
  imports: [ApiErrorNotice, DataTable, PageHeader, Pagination, RouterLink],
  selector: 'app-vehicle-list',
  styleUrl: './vehicle-list.scss',
  templateUrl: './vehicle-list.html',
})
export class VehicleList {
  private readonly service = inject(VehiclesService);
  private readonly selectedCompany = inject(SelectedCompanyService);
  protected readonly title = computed(() => {
    const name = this.selectedCompany.companyName();
    return name ? `Vehículos de ${name}` : 'Vehículos';
  });
  private readonly router = inject(Router);
  private readonly searchInput = new Subject<string>();

  protected readonly search = signal('');
  protected readonly page = signal(1);

  protected readonly query = computed<VehicleQuery>(() => ({
    search: this.search() || undefined,
    page: this.page(),
    pageSize: PAGE_SIZE,
  }));

  protected readonly vehicles = rxResource({
    params: () => ({ query: this.query(), companyId: this.selectedCompany.companyId() }),
    stream: ({ params }) => this.service.list(params.query),
  });

  // Keeps the last successful page while the next request is loading.
  private readonly lastPage = linkedSignal<
    PagedResponse<Vehicle> | undefined,
    PagedResponse<Vehicle> | undefined
  >({
    source: () => (this.vehicles.hasValue() ? this.vehicles.value() : undefined),
    computation: (current, previous) => current ?? previous?.value,
  });
  protected readonly items = computed(() => this.lastPage()?.items ?? []);
  protected readonly total = computed(() => this.lastPage()?.total ?? 0);
  protected readonly failed = computed(() => this.vehicles.error() !== undefined);

  protected readonly columns: TableColumn<Vehicle>[] = [
    { id: 'plate', header: 'Placa', value: (v) => v.plate },
    { id: 'vehicle', header: 'Vehículo', value: (v) => `${v.brand} ${v.model}` },
    { id: 'year', header: 'Año', value: (v) => v.year },
    { id: 'fuel', header: 'Combustible', value: (v) => v.fuelTypeName },
    {
      id: 'tank',
      header: 'Tanque',
      value: (v) => v.tankLiters,
      format: 'liters',
      align: 'end',
    },
    {
      id: 'performance',
      header: 'Rendimiento (km/l)',
      value: (v) => v.combinedKmPerLiter,
      format: 'number',
      align: 'end',
    },
    { id: 'tankSource', header: 'Origen tanque', value: (v) => sourceLabel(v.tankSource) },
    {
      id: 'performanceSource',
      header: 'Origen rendimiento',
      value: (v) => sourceLabel(v.performanceSource),
    },
  ];
  protected readonly actions: TableAction<Vehicle>[] = [{ id: 'edit', label: 'Editar' }];
  protected readonly trackById = (vehicle: Vehicle): string => vehicle.id;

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

  protected onAction(event: TableActionEvent<Vehicle>): void {
    if (event.actionId === 'edit') {
      void this.router.navigate(['/vehicles', event.row.id]);
    }
  }
}
