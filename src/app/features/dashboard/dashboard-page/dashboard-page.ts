import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, linkedSignal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { SelectedCompanyService } from '../../../core/selected-company/selected-company.service';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { DailySpendChart } from '../daily-spend-chart/daily-spend-chart';
import { DASHBOARD_PERIODS, DEFAULT_DASHBOARD_DAYS } from '../dashboard.model';
import { DashboardService } from '../dashboard.service';
import { VehicleRiskList } from '../vehicle-risk-list/vehicle-risk-list';

@Component({
  imports: [
    ApiErrorNotice,
    CurrencyPipe,
    DailySpendChart,
    DecimalPipe,
    PageHeader,
    RouterLink,
    VehicleRiskList,
  ],
  selector: 'app-dashboard-page',
  styleUrl: './dashboard-page.scss',
  templateUrl: './dashboard-page.html',
})
export class DashboardPage {
  private readonly service = inject(DashboardService);
  private readonly selectedCompany = inject(SelectedCompanyService);
  private readonly router = inject(Router);

  protected readonly periods = DASHBOARD_PERIODS;
  protected readonly title = computed(() => {
    const name = this.selectedCompany.companyName();
    return name ? `Panel de ${name}` : 'Panel';
  });

  // The period belongs to the session of one company: switching company goes back to the default.
  protected readonly days = linkedSignal<string | null, number>({
    source: () => this.selectedCompany.companyId(),
    computation: () => DEFAULT_DASHBOARD_DAYS,
  });

  protected readonly dashboard = rxResource({
    params: () => ({ days: this.days(), companyId: this.selectedCompany.companyId() }),
    stream: ({ params }) => this.service.get(params.days),
  });
  protected readonly data = computed(() =>
    this.dashboard.hasValue() ? this.dashboard.value() : undefined,
  );
  protected readonly failed = computed(() => this.dashboard.error() !== undefined);

  protected onDaysChange(value: string): void {
    const days = Number(value);
    if (this.periods.includes(days)) {
      this.days.set(days);
    }
  }

  protected openVehicleAlerts(vehicleId: string): void {
    void this.router.navigate(['/alerts'], { queryParams: { vehicleId } });
  }
}
