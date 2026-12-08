import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { ApiErrorNotice } from '../../../../shared/api-error-notice/api-error-notice';
import { DataTable } from '../../../../shared/ui/data-table/data-table';
import { TableColumn } from '../../../../shared/ui/data-table/data-table.model';
import { PageHeader } from '../../../../shared/ui/page-header/page-header';
import { Pagination } from '../../../../shared/ui/pagination/pagination';
import { StationsService } from '../../stations/stations.service';
import { StatesService } from '../../states/states.service';
import { Paged, ReferencePrice, ReferencePriceQuery } from '../reference-price.model';
import { ReferencePricesService } from '../reference-prices.service';

const PAGE_SIZE = 20;

@Component({
  imports: [ApiErrorNotice, DataTable, PageHeader, Pagination],
  selector: 'app-reference-price-list',
  styleUrl: './reference-price-list.scss',
  templateUrl: './reference-price-list.html',
})
export class ReferencePriceList {
  private readonly service = inject(ReferencePricesService);
  private readonly statesService = inject(StatesService);
  private readonly stationsService = inject(StationsService);

  protected readonly stateId = signal('');
  protected readonly fuelTypeId = signal('');
  protected readonly page = signal(1);
  protected readonly query = computed<ReferencePriceQuery>(() => ({
    stateId: this.stateId() || undefined,
    fuelTypeId: this.fuelTypeId() || undefined,
    page: this.page(),
    pageSize: PAGE_SIZE,
  }));

  protected readonly referencePrices = rxResource({
    params: () => this.query(),
    stream: ({ params }) => this.service.list(params),
  });
  protected readonly states = rxResource({ stream: () => this.statesService.list() });
  protected readonly fuels = rxResource({ stream: () => this.stationsService.fuelTypes() });

  // Keeps the last successful page while the next request is loading.
  private readonly lastPage = linkedSignal<
    Paged<ReferencePrice> | undefined,
    Paged<ReferencePrice> | undefined
  >({
    source: () => (this.referencePrices.hasValue() ? this.referencePrices.value() : undefined),
    computation: (current, previous) => current ?? previous?.value,
  });
  protected readonly items = computed(() => this.lastPage()?.items ?? []);
  protected readonly total = computed(() => this.lastPage()?.total ?? 0);
  protected readonly failed = computed(() => this.referencePrices.error() !== undefined);
  protected readonly filtersFailed = computed(
    () => this.states.error() !== undefined || this.fuels.error() !== undefined,
  );

  protected readonly columns: TableColumn<ReferencePrice>[] = [
    { id: 'state', header: 'Zona', value: (price) => price.stateName },
    { id: 'fuel', header: 'Combustible', value: (price) => price.fuelTypeName },
    {
      id: 'cutoffDate',
      header: 'Fecha',
      value: (price) => price.cutoffDate,
      format: 'date',
    },
    {
      id: 'price',
      header: 'Precio por litro',
      value: (price) => price.price,
      format: 'currency',
      align: 'end',
    },
    {
      id: 'origin',
      header: 'Origen',
      value: (price) => (price.origin === 'CneCalculated' ? 'CNE calculado' : price.origin),
    },
    {
      id: 'stationCount',
      header: 'Estaciones',
      value: (price) => price.stationCount,
      align: 'end',
    },
  ];
  protected readonly trackById = (price: ReferencePrice): string => price.id;

  protected onStateChange(value: string): void {
    this.stateId.set(value);
    this.page.set(1);
  }

  protected onFuelChange(value: string): void {
    this.fuelTypeId.set(value);
    this.page.set(1);
  }
}
