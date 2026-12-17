import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, linkedSignal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { SelectedCompanyService } from '../../../core/selected-company/selected-company.service';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { riskLabel, riskTone } from '../../../shared/models/risk-score';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { DeviationBar } from '../deviation-bar/deviation-bar';
import { DEFAULT_PERFORMANCE_DAYS, PERFORMANCE_PERIODS, sourceLabel } from '../vehicle.model';
import { VehiclesService } from '../vehicles.service';

/**
 * «Vehículos · rendimiento real vs esperado». It draws its own table because the deviation cell
 * holds a bar; the shared table only formats plain values.
 */
@Component({
  imports: [ApiErrorNotice, DecimalPipe, DeviationBar, PageHeader, StatusBadge],
  selector: 'app-vehicle-performance',
  styleUrl: './vehicle-performance.scss',
  templateUrl: './vehicle-performance.html',
})
export class VehiclePerformancePage {
  private readonly service = inject(VehiclesService);
  private readonly selectedCompany = inject(SelectedCompanyService);

  protected readonly periods = PERFORMANCE_PERIODS;
  protected readonly days = linkedSignal<string | null, number>({
    source: () => this.selectedCompany.companyId(),
    computation: () => DEFAULT_PERFORMANCE_DAYS,
  });

  protected readonly performance = rxResource({
    params: () => ({ days: this.days(), companyId: this.selectedCompany.companyId() }),
    stream: ({ params }) => this.service.performance(params.days),
  });
  protected readonly data = computed(() =>
    this.performance.hasValue() ? this.performance.value() : undefined,
  );
  protected readonly failed = computed(() => this.performance.error() !== undefined);

  protected readonly sourceLabel = sourceLabel;
  protected readonly riskTone = riskTone;
  protected readonly riskLabel = riskLabel;

  protected onDaysChange(value: string): void {
    const days = Number(value);
    if (this.periods.includes(days)) {
      this.days.set(days);
    }
  }
}
