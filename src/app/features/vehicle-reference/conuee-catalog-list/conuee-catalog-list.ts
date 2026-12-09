import { DatePipe } from '@angular/common';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { DataTable } from '../../../shared/ui/data-table/data-table';
import { TableColumn } from '../../../shared/ui/data-table/data-table.model';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { Pagination } from '../../../shared/ui/pagination/pagination';
import { PagedResponse } from '../../../shared/models/paged-response';
import { CatalogItem, CatalogQuery } from '../conuee-catalog.model';
import { ConueeCatalogService } from '../conuee-catalog.service';

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 300;
const UPLOAD_SOURCE = 'upload';

function sourceLabel(sourceUrl: string): string {
  if (sourceUrl === UPLOAD_SOURCE) {
    return 'Archivo subido';
  }
  try {
    return new URL(sourceUrl).host;
  } catch {
    return sourceUrl;
  }
}

function applicableLabel(item: CatalogItem): string {
  if (item.isApplicable) {
    return 'Sí';
  }
  return item.notApplicableReason ? `No · ${item.notApplicableReason}` : 'No';
}

@Component({
  imports: [ApiErrorNotice, DataTable, DatePipe, PageHeader, Pagination],
  selector: 'app-conuee-catalog-list',
  styleUrl: './conuee-catalog-list.scss',
  templateUrl: './conuee-catalog-list.html',
})
export class ConueeCatalogList {
  private readonly service = inject(ConueeCatalogService);
  private readonly searchInput = new Subject<string>();

  protected readonly year = signal<number | undefined>(undefined);
  protected readonly versionId = signal('');
  protected readonly search = signal('');
  protected readonly applicable = signal<boolean | undefined>(undefined);
  protected readonly page = signal(1);

  protected readonly query = computed<CatalogQuery>(() => ({
    year: this.year(),
    versionId: this.versionId() || undefined,
    search: this.search() || undefined,
    applicable: this.applicable(),
    page: this.page(),
    pageSize: PAGE_SIZE,
  }));

  protected readonly versions = rxResource({ stream: () => this.service.versions() });
  protected readonly catalog = rxResource({
    params: () => this.query(),
    stream: ({ params }) => this.service.list(params),
  });

  protected readonly years = computed(() => {
    if (!this.versions.hasValue()) {
      return [];
    }
    const years = new Set(this.versions.value().map((version) => version.year));
    return [...years].sort((a, b) => b - a);
  });
  protected readonly yearVersions = computed(() => {
    const year = this.year();
    if (year === undefined || !this.versions.hasValue()) {
      return [];
    }
    return this.versions.value().filter((version) => version.year === year);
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
  protected readonly catalogFailed = computed(() => this.catalog.error() !== undefined);
  protected readonly versionsFailed = computed(() => this.versions.error() !== undefined);

  protected readonly columns: TableColumn<CatalogItem>[] = [
    { id: 'brand', header: 'Marca', value: (item) => item.brand },
    { id: 'model', header: 'Modelo', value: (item) => item.model },
    { id: 'year', header: 'Año', value: (item) => item.year },
    { id: 'fuel', header: 'Combustible', value: (item) => item.fuelTypeText },
    {
      id: 'kmPerLiter',
      header: 'Rendimiento combinado (km/l)',
      value: (item) => item.combinedKmPerLiter,
      format: 'number',
      align: 'end',
    },
    { id: 'applicable', header: 'Aplicable', value: applicableLabel },
    { id: 'version', header: 'Versión', value: (item) => item.versionFileName },
    { id: 'source', header: 'Procedencia', value: (item) => sourceLabel(item.versionSourceUrl) },
    {
      id: 'importedAt',
      header: 'Importada',
      value: (item) => item.versionImportedAt,
      format: 'datetime',
    },
  ];
  protected readonly trackById = (item: CatalogItem): string => item.id;

  constructor() {
    this.searchInput
      .pipe(debounceTime(SEARCH_DEBOUNCE_MS), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((text) => {
        this.search.set(text.trim());
        this.page.set(1);
      });
  }

  protected onYearChange(value: string): void {
    this.year.set(value === '' ? undefined : Number(value));
    this.versionId.set('');
    this.page.set(1);
  }

  protected onVersionChange(value: string): void {
    this.versionId.set(value);
    this.page.set(1);
  }

  protected onSearchInput(value: string): void {
    this.searchInput.next(value);
  }

  protected onApplicableChange(value: string): void {
    this.applicable.set(value === '' ? undefined : value === 'true');
    this.page.set(1);
  }
}
