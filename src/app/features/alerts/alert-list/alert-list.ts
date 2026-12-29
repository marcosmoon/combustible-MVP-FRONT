import { Component, computed, effect, inject, linkedSignal, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { SelectedCompanyService } from '../../../core/selected-company/selected-company.service';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { PagedResponse } from '../../../shared/models/paged-response';
import { DataTable } from '../../../shared/ui/data-table/data-table';
import {
  TableAction,
  TableActionEvent,
  TableColumn,
} from '../../../shared/ui/data-table/data-table.model';
import { ExportButton } from '../../../shared/ui/export-button/export-button';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { Pagination } from '../../../shared/ui/pagination/pagination';
import { StatusBadgeTone } from '../../../shared/ui/status-badge/status-badge';
import {
  ALERT_REVIEW_REASON_LABELS,
  ALERT_REVIEW_STATUS_LABELS,
  AlertReviewStatus,
  LOAD_CHECK_SEVERITY_LABELS,
  LOAD_CONTROL_LABELS,
  LoadCheckSeverity,
} from '../../fuel-loads/fuel-load.model';
import { vehicleLabel } from '../../vehicles/vehicle.model';
import { VehiclesService } from '../../vehicles/vehicles.service';
import { AlertReview } from '../alert-review/alert-review';
import { AlertItem, AlertQuery } from '../alert.model';
import { AlertsService } from '../alerts.service';

const PAGE_SIZE = 20;
const VEHICLE_OPTIONS_LIMIT = 100;

const SEVERITY_TONES: Readonly<Record<LoadCheckSeverity, StatusBadgeTone>> = {
  Critical: 'alert',
  Medium: 'warning',
  Low: 'info',
};

function asStatus(value: string): AlertReviewStatus | '' {
  return value === 'Open' || value === 'Reviewed' ? value : '';
}

function asSeverity(value: string): LoadCheckSeverity | '' {
  return value === 'Critical' || value === 'Medium' || value === 'Low' ? value : '';
}

import { OptionsNotice } from '../../../shared/ui/options-notice/options-notice';

const UNAUTHORIZED_LABEL = 'Carga no autorizada';

function alertName(alert: AlertItem): string {
  return alert.unauthorized ? UNAUTHORIZED_LABEL : LOAD_CONTROL_LABELS[alert.control];
}

function controlLabel(alert: AlertItem): string {
  if (alert.unauthorized) {
    return `${UNAUTHORIZED_LABEL}: ${alert.reasons.map((r) => LOAD_CONTROL_LABELS[r]).join(', ')}`;
  }
  return alert.informative ? `${alertName(alert)} (Informativo)` : alertName(alert);
}

function statusLabel(alert: AlertItem): string {
  if (alert.status !== 'Reviewed') {
    return ALERT_REVIEW_STATUS_LABELS.Open;
  }
  if (!alert.reviewReason) {
    return ALERT_REVIEW_STATUS_LABELS.Reviewed;
  }
  const reason = ALERT_REVIEW_REASON_LABELS[alert.reviewReason];
  return `${ALERT_REVIEW_STATUS_LABELS.Reviewed} · ${reason}`;
}

@Component({
  imports: [
    OptionsNotice,
    ExportButton,
    AlertReview,
    ApiErrorNotice,
    DataTable,
    PageHeader,
    Pagination,
  ],
  selector: 'app-alert-list',
  templateUrl: './alert-list.html',
})
export class AlertList {
  protected readonly vehicleLabel = vehicleLabel;
  private readonly service = inject(AlertsService);
  private readonly vehiclesService = inject(VehiclesService);
  private readonly selectedCompany = inject(SelectedCompanyService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly initial = this.route.snapshot.queryParamMap;
  private readonly queryParams = toSignal(this.route.queryParamMap);

  protected readonly title = computed(() => {
    const name = this.selectedCompany.companyName();
    return name ? `Alertas de ${name}` : 'Alertas';
  });

  // Filters belong to one company: switching company clears them (the vehicle may come from the link).
  protected readonly status = linkedSignal<string | null, AlertReviewStatus | ''>({
    source: () => this.selectedCompany.companyId(),
    computation: (_, previous) => {
      const status = previous ? null : this.initial.get('status');
      return status === null ? 'Open' : asStatus(status);
    },
  });
  protected readonly severity = linkedSignal<string | null, LoadCheckSeverity | ''>({
    source: () => this.selectedCompany.companyId(),
    computation: (_, previous) => (previous ? '' : asSeverity(this.initial.get('severity') ?? '')),
  });
  protected readonly vehicleId = linkedSignal<
    { companyId: string | null; vehicleId: string },
    string
  >({
    source: () => ({
      companyId: this.selectedCompany.companyId(),
      vehicleId: this.queryParams()?.get('vehicleId') ?? '',
    }),
    computation: (source, previous) =>
      previous && previous.source.companyId !== source.companyId ? '' : source.vehicleId,
  });
  protected readonly from = linkedSignal<string | null, string>({
    source: () => this.selectedCompany.companyId(),
    computation: (_, previous) => (previous ? '' : (this.initial.get('from') ?? '')),
  });
  protected readonly to = linkedSignal<string | null, string>({
    source: () => this.selectedCompany.companyId(),
    computation: (_, previous) => (previous ? '' : (this.initial.get('to') ?? '')),
  });
  protected readonly page = signal(Number(this.initial.get('page')) || 1);

  // The URL keeps the filters, so coming back from a load shows the list as it was.
  private readonly keepInUrl = effect(() => {
    const status = this.status();
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        // «Abiertas» is the default; «Todas» is an empty value that must survive.
        status: status === 'Open' ? null : status,
        severity: this.severity() || null,
        vehicleId: this.vehicleId() || null,
        from: this.from() || null,
        to: this.to() || null,
        page: this.page() > 1 ? this.page() : null,
      },
      replaceUrl: true,
    });
  });

  protected readonly query = computed<AlertQuery>(() => ({
    status: this.status() || undefined,
    severity: this.severity() || undefined,
    vehicleId: this.vehicleId() || undefined,
    from: this.from() || undefined,
    to: this.to() || undefined,
    page: this.page(),
    pageSize: PAGE_SIZE,
  }));

  protected readonly exportAlerts = (): Observable<Blob> => this.service.export(this.query());

  protected readonly alerts = rxResource({
    params: () => ({ query: this.query(), companyId: this.selectedCompany.companyId() }),
    stream: ({ params }) => this.service.list(params.query),
  });

  protected readonly vehicles = rxResource({
    params: () => ({ companyId: this.selectedCompany.companyId() }),
    stream: () => this.vehiclesService.list({ page: 1, pageSize: VEHICLE_OPTIONS_LIMIT }),
  });
  protected readonly vehicleOptions = computed(() =>
    this.vehicles.hasValue() ? this.vehicles.value().items : [],
  );

  // Keeps the last successful page while the next request is loading.
  private readonly lastPage = linkedSignal<
    PagedResponse<AlertItem> | undefined,
    PagedResponse<AlertItem> | undefined
  >({
    source: () => (this.alerts.hasValue() ? this.alerts.value() : undefined),
    computation: (current, previous) => current ?? previous?.value,
  });
  protected readonly items = computed(() => this.lastPage()?.items ?? []);
  protected readonly total = computed(() => this.lastPage()?.total ?? 0);
  protected readonly failed = computed(() => this.alerts.error() !== undefined);
  protected readonly vehiclesFailed = computed(() => this.vehicles.error() !== undefined);
  protected readonly emptyText = computed(() =>
    this.status() === 'Open' ? 'No hay alertas abiertas.' : 'No hay alertas con estos filtros.',
  );

  protected readonly columns: TableColumn<AlertItem>[] = [
    {
      id: 'when',
      header: 'Fecha y hora',
      value: (a) => `${a.loadDate}T${a.loadTime}`,
      format: 'datetime',
    },
    { id: 'vehicle', header: 'Vehículo', value: (a) => a.vehiclePlate },
    { id: 'driver', header: 'Conductor', value: (a) => a.driverName },
    {
      id: 'control',
      header: 'Control',
      value: (a) => controlLabel(a),
    },
    {
      id: 'severity',
      header: 'Severidad',
      value: (a) => LOAD_CHECK_SEVERITY_LABELS[a.severity],
      format: 'badge',
      tone: (a) => SEVERITY_TONES[a.severity],
    },
    { id: 'description', header: 'Qué pasó', value: (a) => a.description },
    {
      id: 'status',
      header: 'Estado',
      value: (a) => statusLabel(a),
    },
    { id: 'note', header: 'Comentario', value: (a) => a.reviewNote },
  ];
  protected readonly actions: TableAction<AlertItem>[] = [
    {
      id: 'review',
      label: 'Revisar',
      visible: (a) => a.status === 'Open',
      ariaLabel: (a) =>
        `Revisar alerta de ${alertName(a)} de ${a.vehiclePlate ?? 'carga sin vehículo'}`,
    },
    {
      id: 'reopen',
      label: 'Reabrir',
      visible: (a) => a.status === 'Reviewed',
      ariaLabel: (a) =>
        `Reabrir alerta de ${alertName(a)} de ${a.vehiclePlate ?? 'carga sin vehículo'}`,
    },
    {
      id: 'detail',
      label: 'Ver carga',
      ariaLabel: (a) =>
        `Ver la carga del ${a.loadDate} ${a.loadTime} de ${a.vehiclePlate ?? 'carga sin vehículo'}`,
    },
  ];
  protected readonly trackById = (alert: AlertItem): string => alert.checkId;
  protected readonly rowClass = (alert: AlertItem): string | null =>
    alert.status === 'Reviewed' ? 'row--dimmed' : null;

  protected readonly reviewId = signal<string | null>(null);
  protected readonly reopenId = signal<string | null>(null);

  protected onAction(event: TableActionEvent<AlertItem>): void {
    if (event.actionId === 'review') {
      this.reviewId.set(event.row.checkId);
    } else if (event.actionId === 'reopen') {
      this.reopenId.set(event.row.checkId);
    } else if (event.actionId === 'detail') {
      void this.router.navigate(['/fuel-loads', event.row.loadId]);
    }
  }

  protected onUpdated(): void {
    this.closeDialogs();
    this.alerts.reload();
  }

  protected closeDialogs(): void {
    this.reviewId.set(null);
    this.reopenId.set(null);
  }

  protected onStatusChange(value: string): void {
    this.status.set(asStatus(value));
    this.page.set(1);
  }

  protected onSeverityChange(value: string): void {
    this.severity.set(asSeverity(value));
    this.page.set(1);
  }

  protected onVehicleChange(value: string): void {
    this.vehicleId.set(value);
    this.page.set(1);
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
