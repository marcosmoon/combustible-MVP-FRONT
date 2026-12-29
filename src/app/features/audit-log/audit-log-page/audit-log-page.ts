import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { toSaveError } from '../../../shared/api-error-notice/save-error';
import { PagedResponse } from '../../../shared/models/paged-response';
import { DataTable } from '../../../shared/ui/data-table/data-table';
import {
  TableAction,
  TableActionEvent,
  TableColumn,
} from '../../../shared/ui/data-table/data-table.model';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { Pagination } from '../../../shared/ui/pagination/pagination';
import { ClientsService } from '../../clients/clients.service';
import { AuditDetailDialog } from '../audit-detail-dialog/audit-detail-dialog';
import {
  AUDIT_ENTITY_TYPES,
  AuditEntry,
  AuditLogQuery,
  actionLabel,
  entityTypeLabel,
} from '../audit-log.model';
import { AuditLogService } from '../audit-log.service';

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 300;
const LIST_ERROR = 'No se pudo cargar la bitácora. Intenta de nuevo.';

/** «Bitácora de cambios»: read-only, superadmin only, all companies. Filters and paging run in the API. */
@Component({
  imports: [ApiErrorNotice, AuditDetailDialog, DataTable, PageHeader, Pagination],
  selector: 'app-audit-log-page',
  templateUrl: './audit-log-page.html',
})
export class AuditLogPage {
  private readonly service = inject(AuditLogService);
  private readonly clientsService = inject(ClientsService);

  private readonly userInput = new Subject<string>();

  constructor() {
    this.userInput
      .pipe(debounceTime(SEARCH_DEBOUNCE_MS), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((value) => {
        this.userName.set(value.trim());
        this.page.set(1);
      });
  }

  protected readonly entityTypes = AUDIT_ENTITY_TYPES;
  protected readonly companyId = signal('');
  protected readonly entityType = signal('');
  protected readonly userName = signal('');
  protected readonly from = signal('');
  protected readonly to = signal('');
  protected readonly page = signal(1);

  protected readonly query = computed<AuditLogQuery>(() => ({
    companyId: this.companyId() || undefined,
    entityType: this.entityType() || undefined,
    userName: this.userName() || undefined,
    from: this.from() || undefined,
    to: this.to() || undefined,
    page: this.page(),
    pageSize: PAGE_SIZE,
  }));

  protected readonly entries = rxResource({
    params: () => this.query(),
    stream: ({ params }) => this.service.list(params),
  });

  protected readonly companies = rxResource({ stream: () => this.clientsService.list() });
  protected readonly companyOptions = computed(() =>
    this.companies.hasValue() ? this.companies.value() : [],
  );
  protected readonly companiesFailed = computed(() => this.companies.error() !== undefined);

  // Keeps the last successful page while the next request is loading.
  private readonly lastPage = linkedSignal<
    PagedResponse<AuditEntry> | undefined,
    PagedResponse<AuditEntry> | undefined
  >({
    source: () => (this.entries.hasValue() ? this.entries.value() : undefined),
    computation: (current, previous) => current ?? previous?.value,
  });
  protected readonly items = computed(() => this.lastPage()?.items ?? []);
  protected readonly total = computed(() => this.lastPage()?.total ?? 0);
  protected readonly errorMessage = computed(() => {
    const error = this.entries.error();
    return error === undefined ? null : (toSaveError(error, [], LIST_ERROR).message ?? LIST_ERROR);
  });

  protected readonly columns: TableColumn<AuditEntry>[] = [
    { id: 'when', header: 'Fecha y hora', value: (e) => e.occurredAt, format: 'datetime' },
    { id: 'company', header: 'Empresa', value: (e) => e.companyName },
    { id: 'user', header: 'Usuario', value: (e) => e.userName },
    { id: 'action', header: 'Acción', value: (e) => actionLabel(e.action) },
    { id: 'entity', header: 'Entidad', value: (e) => entityTypeLabel(e.entityType) },
    { id: 'summary', header: 'Resumen', value: (e) => e.summary },
  ];
  protected readonly actions: TableAction<AuditEntry>[] = [
    {
      id: 'detail',
      label: 'Ver detalle',
      variant: 'secondary',
      ariaLabel: (e) => `Ver detalle del cambio: ${e.summary}`,
    },
  ];
  protected readonly trackById = (entry: AuditEntry): string => entry.id;

  protected readonly selected = signal<AuditEntry | null>(null);

  protected onAction(event: TableActionEvent<AuditEntry>): void {
    if (event.actionId === 'detail') {
      this.selected.set(event.row);
    }
  }

  protected onCompanyChange(value: string): void {
    this.companyId.set(value);
    this.page.set(1);
  }

  protected onEntityTypeChange(value: string): void {
    this.entityType.set(value);
    this.page.set(1);
  }

  /** Applied like the other filters, after a pause in the typing. */
  protected onUserInput(value: string): void {
    this.userInput.next(value);
  }

  protected onFromChange(value: string): void {
    this.from.set(value);
    this.page.set(1);
  }

  protected onToChange(value: string): void {
    this.to.set(value);
    this.page.set(1);
  }
}
