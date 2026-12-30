import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { SelectedCompanyService } from '../../../core/selected-company/selected-company.service';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { ExportButton } from '../../../shared/ui/export-button/export-button';
import { Skeleton } from '../../../shared/ui/skeleton/skeleton';
import { StatCard } from '../../../shared/ui/stat-card/stat-card';
import { AlertReview } from '../../alerts/alert-review/alert-review';
import { AlertsService } from '../../alerts/alerts.service';
import { FuelLoadsService } from '../../fuel-loads/fuel-loads.service';
import { PendingAlerts } from '../pending-alerts/pending-alerts';
import { RecentLoads } from '../recent-loads/recent-loads';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { DailySpendChart } from '../daily-spend-chart/daily-spend-chart';
import { DashboardService } from '../dashboard.service';
import { ReportPeriod, defaultDays, periodLabel } from '../../report-periods/report-period.model';
import { ReportPeriodsService } from '../../report-periods/report-periods.service';
import { VehicleRiskList } from '../vehicle-risk-list/vehicle-risk-list';

@Component({
  imports: [
    AlertReview,
    ApiErrorNotice,
    CurrencyPipe,
    DailySpendChart,
    DecimalPipe,
    ExportButton,
    PageHeader,
    PendingAlerts,
    RecentLoads,
    RouterLink,
    Skeleton,
    StatCard,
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
  private readonly periodsService = inject(ReportPeriodsService);

  private readonly loadsService = inject(FuelLoadsService);

  private readonly recentResource = rxResource({
    params: () => ({ companyId: this.selectedCompany.companyId() }),
    stream: () => this.loadsService.list({ page: 1, pageSize: 5 }),
  });
  protected readonly recentLoads = computed(() =>
    this.recentResource.hasValue() ? this.recentResource.value().items : undefined,
  );
  protected readonly recentFailed = computed(() => this.recentResource.error() !== undefined);

  private readonly alertsService = inject(AlertsService);

  // Not bound to the period: an alert stays pending until someone reviews it.
  protected readonly alertsResource = rxResource({
    params: () => ({ companyId: this.selectedCompany.companyId() }),
    stream: () => this.alertsService.list({ page: 1, pageSize: 5 }),
  });
  protected readonly alerts = computed(() =>
    this.alertsResource.hasValue() ? this.alertsResource.value().items : undefined,
  );
  protected readonly alertsFailed = computed(() => this.alertsResource.error() !== undefined);
  protected readonly reviewId = signal<string | null>(null);
  protected readonly reopenId = signal<string | null>(null);

  protected readonly periodsResource = rxResource({
    params: () => this.selectedCompany.companyId(),
    stream: () => this.periodsService.list('Dashboard'),
  });
  protected readonly periods = computed(() =>
    this.periodsResource.hasValue() ? this.periodsResource.value() : [],
  );
  protected readonly periodLabel = periodLabel;
  protected readonly title = computed(() => {
    const name = this.selectedCompany.companyName();
    return name ? `Panel de ${name}` : 'Panel';
  });

  // The period belongs to one company: its options come from the API and the default is preselected.
  protected readonly days = linkedSignal<ReportPeriod[], number | null>({
    source: this.periods,
    computation: (periods) => defaultDays(periods),
  });

  protected readonly dashboard = rxResource({
    params: () => {
      const days = this.days();
      return days === null ? undefined : { days, companyId: this.selectedCompany.companyId() };
    },
    stream: ({ params }) => this.service.get(params.days),
  });
  protected readonly data = computed(() =>
    this.dashboard.hasValue() ? this.dashboard.value() : undefined,
  );
  protected readonly periodsFailed = computed(() => this.periodsResource.error() !== undefined);
  protected readonly failed = computed(
    () => this.periodsFailed() || this.dashboard.error() !== undefined,
  );

  protected readonly exportLoss = (): Observable<Blob> => this.service.exportLoss(this.days() ?? 0);

  protected onDaysChange(value: string): void {
    const days = Number(value);
    if (this.periods().some((period) => period.days === days)) {
      this.days.set(days);
    }
  }

  protected onAlertUpdated(): void {
    this.closeDialogs();
    this.alertsResource.reload();
    this.dashboard.reload();
  }

  protected closeDialogs(): void {
    this.reviewId.set(null);
    this.reopenId.set(null);
  }

  protected openVehicleAlerts(vehicleId: string): void {
    void this.router.navigate(['/alerts'], { queryParams: { vehicleId } });
  }
}
