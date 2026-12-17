import { Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { SelectedCompanyService } from '../../../core/selected-company/selected-company.service';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { toSaveError } from '../../../shared/api-error-notice/save-error';
import { ConfirmDialog } from '../../../shared/ui/confirm-dialog/confirm-dialog';
import { DataTable } from '../../../shared/ui/data-table/data-table';
import {
  TableAction,
  TableActionEvent,
  TableColumn,
} from '../../../shared/ui/data-table/data-table.model';
import { PeriodDialog } from '../period-dialog/period-dialog';
import {
  REPORT_PERIOD_FIELDS,
  ReportPeriod,
  ReportPeriodScope,
  UpdateReportPeriodRequest,
  periodLabel,
} from '../report-period.model';
import { ReportPeriodsService } from '../report-periods.service';

const SAVE_ERROR = 'No se pudo guardar el periodo. Intenta de nuevo.';
const DELETE_ERROR = 'No se pudo eliminar el periodo. Intenta de nuevo.';

/** Periods of one report scope: read-only for dispatchers, editable for the superadmin. */
@Component({
  imports: [ApiErrorNotice, ConfirmDialog, DataTable, PeriodDialog],
  selector: 'app-period-section',
  styleUrl: './period-section.scss',
  templateUrl: './period-section.html',
})
export class PeriodSection {
  readonly scope = input.required<ReportPeriodScope>();
  readonly title = input.required<string>();
  readonly editable = input(false);

  private readonly service = inject(ReportPeriodsService);
  private readonly selectedCompany = inject(SelectedCompanyService);

  protected readonly periods = rxResource({
    params: () => ({ scope: this.scope(), companyId: this.selectedCompany.companyId() }),
    stream: ({ params }) => this.service.list(params.scope),
  });
  protected readonly items = computed(() => (this.periods.hasValue() ? this.periods.value() : []));
  protected readonly failed = computed(() => this.periods.error() !== undefined);

  protected readonly dialogOpen = signal(false);
  protected readonly editing = signal<ReportPeriod | null>(null);
  protected readonly deleting = signal<ReportPeriod | null>(null);
  protected readonly saving = signal(false);
  protected readonly saveError = signal<string | null>(null);
  protected readonly serverErrors = signal<Record<string, string[]>>({});
  protected readonly actionError = signal<string | null>(null);

  protected readonly columns: TableColumn<ReportPeriod>[] = [
    { id: 'days', header: 'Periodo', value: (p) => periodLabel(p.days) },
    {
      id: 'default',
      header: 'Predeterminado',
      value: (p) => (p.isDefault ? 'Predeterminado' : null),
      format: 'badge',
      tone: () => 'success',
    },
  ];
  protected readonly actions = computed<TableAction<ReportPeriod>[]>(() =>
    this.editable()
      ? [
          {
            id: 'edit',
            label: 'Editar',
            ariaLabel: (p) => `Editar periodo de ${periodLabel(p.days)}`,
          },
          {
            id: 'delete',
            label: 'Eliminar',
            variant: 'danger',
            ariaLabel: (p) => `Eliminar periodo de ${periodLabel(p.days)}`,
          },
        ]
      : [],
  );
  protected readonly periodLabel = periodLabel;
  protected readonly trackById = (item: ReportPeriod): string => item.id;

  protected openAdd(): void {
    this.resetFeedback();
    this.editing.set(null);
    this.dialogOpen.set(true);
  }

  protected onAction(event: TableActionEvent<ReportPeriod>): void {
    this.resetFeedback();
    if (event.actionId === 'edit') {
      this.editing.set(event.row);
      this.dialogOpen.set(true);
    } else if (event.actionId === 'delete') {
      this.deleting.set(event.row);
    }
  }

  protected closeDialog(): void {
    this.dialogOpen.set(false);
  }

  protected save(request: UpdateReportPeriodRequest): void {
    if (this.saving()) {
      return;
    }
    this.saving.set(true);
    this.resetFeedback();
    const current = this.editing();
    const call = current
      ? this.service.update(current.id, request)
      : this.service.create({ scope: this.scope(), ...request });
    call.subscribe({
      next: () => {
        this.saving.set(false);
        this.dialogOpen.set(false);
        this.periods.reload();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        const result = toSaveError(error, REPORT_PERIOD_FIELDS, SAVE_ERROR);
        this.serverErrors.set(result.fieldErrors);
        this.saveError.set(result.message);
      },
    });
  }

  protected confirmDelete(): void {
    const item = this.deleting();
    if (!item || this.saving()) {
      return;
    }
    this.saving.set(true);
    this.service.delete(item.id).subscribe({
      next: () => {
        this.saving.set(false);
        this.deleting.set(null);
        this.periods.reload();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.deleting.set(null);
        this.actionError.set(toSaveError(error, [], DELETE_ERROR).message ?? DELETE_ERROR);
      },
    });
  }

  protected cancelDelete(): void {
    this.deleting.set(null);
  }

  private resetFeedback(): void {
    this.saveError.set(null);
    this.serverErrors.set({});
    this.actionError.set(null);
  }
}
