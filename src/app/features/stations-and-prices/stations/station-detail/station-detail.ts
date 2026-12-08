import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiErrorNotice } from '../../../../shared/api-error-notice/api-error-notice';
import { DataTable } from '../../../../shared/ui/data-table/data-table';
import { TableColumn } from '../../../../shared/ui/data-table/data-table.model';
import { PageHeader } from '../../../../shared/ui/page-header/page-header';
import { Pagination } from '../../../../shared/ui/pagination/pagination';
import { FuelPrice, Paged, PriceHistoryQuery, STATION_ORIGIN_LABELS } from '../station.model';
import { StationsService } from '../stations.service';

const PAGE_SIZE = 20;

@Component({
  imports: [ApiErrorNotice, CurrencyPipe, DataTable, DatePipe, PageHeader, Pagination, RouterLink],
  selector: 'app-station-detail',
  styleUrl: './station-detail.scss',
  templateUrl: './station-detail.html',
})
export class StationDetail {
  private readonly service = inject(StationsService);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';

  protected readonly originLabels = STATION_ORIGIN_LABELS;
  protected readonly fuelTypeId = signal('');
  protected readonly page = signal(1);
  protected readonly date = signal('');
  protected readonly query = computed<PriceHistoryQuery>(() => ({
    fuelTypeId: this.fuelTypeId() || undefined,
    page: this.page(),
    pageSize: PAGE_SIZE,
  }));

  protected readonly station = rxResource({ stream: () => this.service.get(this.id) });
  protected readonly history = rxResource({
    params: () => this.query(),
    stream: ({ params }) => this.service.priceHistory(this.id, params),
  });
  // No date chosen yet: the resource stays idle.
  protected readonly pricesAt = rxResource({
    params: () => this.date() || undefined,
    stream: ({ params }) => this.service.pricesAt(this.id, params),
  });
  protected readonly fuels = rxResource({ stream: () => this.service.fuelTypes() });

  // Keeps the last successful page while the next request is loading.
  private readonly lastPage = linkedSignal<
    Paged<FuelPrice> | undefined,
    Paged<FuelPrice> | undefined
  >({
    source: () => (this.history.hasValue() ? this.history.value() : undefined),
    computation: (current, previous) => current ?? previous?.value,
  });
  protected readonly items = computed(() => this.lastPage()?.items ?? []);
  protected readonly total = computed(() => this.lastPage()?.total ?? 0);

  protected readonly columns: TableColumn<FuelPrice>[] = [
    {
      id: 'effectiveAt',
      header: 'Vigente desde',
      value: (price) => price.effectiveAt,
      format: 'datetime',
    },
    { id: 'fuel', header: 'Combustible', value: (price) => price.fuelTypeName },
    {
      id: 'price',
      header: 'Precio por litro',
      value: (price) => price.price,
      format: 'currency',
      align: 'end',
    },
  ];
  protected readonly trackById = (price: FuelPrice): string => price.id;

  protected onFuelChange(value: string): void {
    this.fuelTypeId.set(value);
    this.page.set(1);
  }
}
