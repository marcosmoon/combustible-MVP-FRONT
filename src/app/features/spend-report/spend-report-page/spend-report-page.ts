import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Observable } from 'rxjs';
import { SelectedCompanyService } from '../../../core/selected-company/selected-company.service';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { riskLabel, riskTone } from '../../../shared/models/risk-score';
import { DataTable } from '../../../shared/ui/data-table/data-table';
import { TableColumn } from '../../../shared/ui/data-table/data-table.model';
import { ExportButton } from '../../../shared/ui/export-button/export-button';
import { StatCard } from '../../../shared/ui/stat-card/stat-card';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { ReportPeriod, defaultDays, periodLabel } from '../../report-periods/report-period.model';
import { ReportPeriodsService } from '../../report-periods/report-periods.service';
import { SpendGroupBy, SpendReport, SpendReportItem } from '../spend-report.model';
import { SpendReportService } from '../spend-report.service';

/** «Reporte de gasto»: spend and liters per vehicle or driver, ranked by open-alert risk. All figures come from the API. */
@Component({
  imports: [
    ApiErrorNotice,
    CurrencyPipe,
    DataTable,
    DecimalPipe,
    ExportButton,
    PageHeader,
    StatCard,
  ],
  selector: 'app-spend-report-page',
  templateUrl: './spend-report-page.html',
})
export class SpendReportPage {
  private readonly service = inject(SpendReportService);
  private readonly selectedCompany = inject(SelectedCompanyService);
  private readonly periodsService = inject(ReportPeriodsService);

  protected readonly periodsResource = rxResource({
    params: () => this.selectedCompany.companyId(),
    stream: () => this.periodsService.list('Performance'),
  });
  protected readonly periods = computed(() =>
    this.periodsResource.hasValue() ? this.periodsResource.value() : [],
  );
  protected readonly periodLabel = periodLabel;
  protected readonly days = linkedSignal<ReportPeriod[], number | null>({
    source: this.periods,
    computation: (periods) => defaultDays(periods),
  });
  protected readonly groupBy = signal<SpendGroupBy>('vehicle');

  protected readonly report = rxResource({
    params: () => {
      const days = this.days();
      return days === null
        ? undefined
        : { days, groupBy: this.groupBy(), companyId: this.selectedCompany.companyId() };
    },
    stream: ({ params }) => this.service.get(params.days, params.groupBy),
  });
  /** Keeps the last report of the same company while a new one loads; never shows another company's data. */
  protected readonly data = linkedSignal<
    { companyId: string | null; value: SpendReport | undefined },
    SpendReport | undefined
  >({
    source: () => ({
      companyId: this.selectedCompany.companyId(),
      value: this.report.hasValue() ? this.report.value() : undefined,
    }),
    computation: (current, previous) =>
      current.value ??
      (previous?.source.companyId === current.companyId ? previous?.value : undefined),
  });
  protected readonly periodsFailed = computed(() => this.periodsResource.error() !== undefined);
  protected readonly failed = computed(
    () => this.periodsFailed() || this.report.error() !== undefined,
  );

  protected readonly columns = computed<TableColumn<SpendReportItem>[]>(() => [
    {
      id: 'name',
      header: this.groupBy() === 'driver' ? 'Conductor' : 'Vehículo',
      value: (i) => i.name,
    },
    { id: 'amount', header: 'Gasto', value: (i) => i.amount, format: 'currency', align: 'end' },
    { id: 'liters', header: 'Litros', value: (i) => i.liters, format: 'liters', align: 'end' },
    { id: 'loads', header: 'Cargas', value: (i) => i.loadsCount, format: 'integer', align: 'end' },
    {
      id: 'price',
      header: 'Precio promedio',
      value: (i) => i.averagePricePerLiter,
      format: 'currency',
      align: 'end',
    },
    {
      id: 'score',
      header: 'Riesgo',
      value: (i) => riskLabel(i.score),
      format: 'badge',
      tone: (i) => riskTone(i.score),
    },
    {
      id: 'critical',
      header: 'Críticas',
      value: (i) => i.criticalCount,
      format: 'integer',
      align: 'end',
    },
    {
      id: 'medium',
      header: 'Medias',
      value: (i) => i.mediumCount,
      format: 'integer',
      align: 'end',
    },
    { id: 'low', header: 'Bajas', value: (i) => i.lowCount, format: 'integer', align: 'end' },
  ]);
  protected readonly trackById = (item: SpendReportItem): string => item.id ?? 'unassigned';

  protected readonly exportReport = (): Observable<Blob> =>
    this.service.export(this.days() ?? 0, this.groupBy());

  protected onDaysChange(value: string): void {
    const days = Number(value);
    if (this.periods().some((period) => period.days === days)) {
      this.days.set(days);
    }
  }

  protected onGroupByChange(value: string): void {
    if (value === 'vehicle' || value === 'driver') {
      this.groupBy.set(value);
    }
  }
}
