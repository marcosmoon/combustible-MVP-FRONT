import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, linkedSignal } from '@angular/core';
import { Observable } from 'rxjs';
import { rxResource } from '@angular/core/rxjs-interop';
import { SelectedCompanyService } from '../../../core/selected-company/selected-company.service';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { riskLabel, riskTone } from '../../../shared/models/risk-score';
import { ExportButton } from '../../../shared/ui/export-button/export-button';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { DeviationBar } from '../deviation-bar/deviation-bar';
import { sourceLabel } from '../vehicle.model';
import { ReportPeriod, defaultDays, periodLabel } from '../../report-periods/report-period.model';
import { ReportPeriodsService } from '../../report-periods/report-periods.service';
import { VehiclesService } from '../vehicles.service';

/**
 * «Vehículos · rendimiento real vs esperado». It draws its own table because the deviation cell
 * holds a bar; the shared table only formats plain values.
 */
@Component({
  imports: [ExportButton, ApiErrorNotice, DecimalPipe, DeviationBar, PageHeader, StatusBadge],
  selector: 'app-vehicle-performance',
  styleUrl: './vehicle-performance.scss',
  templateUrl: './vehicle-performance.html',
})
export class VehiclePerformancePage {
  private readonly service = inject(VehiclesService);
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

  protected readonly exportPerformance = (): Observable<Blob> =>
    this.service.exportPerformance(this.days() ?? 0);

  protected readonly performance = rxResource({
    params: () => {
      const days = this.days();
      return days === null ? undefined : { days, companyId: this.selectedCompany.companyId() };
    },
    stream: ({ params }) => this.service.performance(params.days),
  });
  protected readonly data = computed(() =>
    this.performance.hasValue() ? this.performance.value() : undefined,
  );
  protected readonly periodsFailed = computed(() => this.periodsResource.error() !== undefined);
  protected readonly failed = computed(
    () => this.periodsFailed() || this.performance.error() !== undefined,
  );

  protected readonly sourceLabel = sourceLabel;
  protected readonly riskTone = riskTone;
  protected readonly riskLabel = riskLabel;

  protected onDaysChange(value: string): void {
    const days = Number(value);
    if (this.periods().some((period) => period.days === days)) {
      this.days.set(days);
    }
  }
}
