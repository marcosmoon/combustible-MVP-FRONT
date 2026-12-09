import { Component, computed, inject, linkedSignal, output, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { ApiErrorNotice } from '../../../../shared/api-error-notice/api-error-notice';
import { DataTable } from '../../../../shared/ui/data-table/data-table';
import {
  TableAction,
  TableActionEvent,
  TableColumn,
} from '../../../../shared/ui/data-table/data-table.model';
import { Pagination } from '../../../../shared/ui/pagination/pagination';
import { PagedResponse } from '../../../../shared/models/paged-response';
import { CatalogItem, CatalogQuery } from '../../conuee-catalog.model';
import { ConueeCatalogService } from '../../conuee-catalog.service';

const PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 300;

@Component({
  imports: [ApiErrorNotice, DataTable, Pagination],
  selector: 'app-conuee-catalog-picker',
  styleUrl: './conuee-catalog-picker.scss',
  templateUrl: './conuee-catalog-picker.html',
})
export class ConueeCatalogPicker {
  private readonly service = inject(ConueeCatalogService);
  private readonly searchInput = new Subject<string>();

  readonly picked = output<CatalogItem>();

  protected readonly search = signal('');
  protected readonly page = signal(1);
  protected readonly query = computed<CatalogQuery>(() => ({
    applicable: true,
    search: this.search() || undefined,
    page: this.page(),
    pageSize: PAGE_SIZE,
  }));

  protected readonly catalog = rxResource({
    params: () => this.query(),
    stream: ({ params }) => this.service.list(params),
  });

  // Keeps the last successful page while the next request is loading.
  private readonly lastPage = linkedSignal<
    PagedResponse<CatalogItem> | undefined,
    PagedResponse<CatalogItem> | undefined
  >({
    source: () => (this.catalog.hasValue() ? this.catalog.value() : undefined),
    computation: (current, previous) => current ?? previous?.value,
  });
  protected readonly items = computed(() => this.lastPage()?.items ?? []);
  protected readonly total = computed(() => this.lastPage()?.total ?? 0);
  protected readonly failed = computed(() => this.catalog.error() !== undefined);

  protected readonly columns: TableColumn<CatalogItem>[] = [
    { id: 'brand', header: 'Marca', value: (item) => item.brand },
    { id: 'model', header: 'Modelo', value: (item) => item.model },
    { id: 'year', header: 'Año', value: (item) => item.year },
    { id: 'fuel', header: 'Combustible CONUEE', value: (item) => item.fuelTypeText },
    {
      id: 'kmPerLiter',
      header: 'Rendimiento (km/l)',
      value: (item) => item.combinedKmPerLiter,
      format: 'number',
      align: 'end',
    },
  ];
  protected readonly actions: TableAction<CatalogItem>[] = [{ id: 'pick', label: 'Elegir' }];
  protected readonly trackById = (item: CatalogItem): string => item.id;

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

  protected onAction(event: TableActionEvent<CatalogItem>): void {
    if (event.actionId === 'pick') {
      this.picked.emit(event.row);
    }
  }
}
