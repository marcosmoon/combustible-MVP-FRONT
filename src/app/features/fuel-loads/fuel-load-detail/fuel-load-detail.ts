import { CurrencyPipe, DatePipe, DecimalPipe, Location } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { SelectedCompanyService } from '../../../core/selected-company/selected-company.service';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { StatusBadge, StatusBadgeTone } from '../../../shared/ui/status-badge/status-badge';
import { AlertReview } from '../../alerts/alert-review/alert-review';
import { AmountCapPanel } from '../amount-cap-panel/amount-cap-panel';
import { AttachTicket } from '../attach-ticket/attach-ticket';
import { CHECK_GROUPS, checkBadgeLabel, checkBadgeTone } from '../check-display';
import { CheckValue } from '../check-value/check-value';
import { CorrectVehicle } from '../correct-vehicle/correct-vehicle';
import {
  ALERT_REVIEW_REASON_LABELS,
  ALERT_REVIEW_STATUS_LABELS,
  FUEL_LOAD_AUTHORIZATION_LABELS,
  FuelLoad,
  LOAD_CHECK_ORIGIN_LABELS,
  LOAD_CONTROL_LABELS,
  LoadCheck,
} from '../fuel-load.model';
import { FuelLoadsService } from '../fuel-loads.service';
import { ReleaseLoad } from '../release-load/release-load';

interface GroupView {
  id: string;
  title: string;
  checks: LoadCheck[];
}

@Component({
  imports: [
    AlertReview,
    AmountCapPanel,
    ApiErrorNotice,
    AttachTicket,
    CheckValue,
    CorrectVehicle,
    CurrencyPipe,
    DatePipe,
    DecimalPipe,
    PageHeader,
    ReleaseLoad,
    RouterLink,
    StatusBadge,
  ],
  selector: 'app-fuel-load-detail',
  styleUrl: './fuel-load-detail.scss',
  templateUrl: './fuel-load-detail.html',
})
export class FuelLoadDetail {
  private readonly service = inject(FuelLoadsService);
  private readonly selectedCompany = inject(SelectedCompanyService);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly cameFromTheApp =
    this.router.lastSuccessfulNavigation()?.previousNavigation != null;
  private readonly id = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((params) => params.get('id'))),
    { initialValue: null },
  );

  protected readonly loadResource = rxResource({
    params: () => ({ id: this.id(), companyId: this.selectedCompany.companyId() }),
    stream: ({ params }) => this.service.get(params.id ?? ''),
  });
  protected readonly data = computed(() =>
    this.loadResource.hasValue() ? this.loadResource.value() : undefined,
  );
  protected readonly notFound = computed(() => {
    const error = this.loadResource.error();
    return error instanceof HttpErrorResponse && error.status === 404;
  });
  protected readonly failed = computed(
    () => this.loadResource.error() !== undefined && !this.notFound(),
  );

  protected readonly controlLabels = LOAD_CONTROL_LABELS;
  protected readonly originLabels = LOAD_CHECK_ORIGIN_LABELS;
  protected readonly reviewLabels = ALERT_REVIEW_STATUS_LABELS;
  protected readonly reasonLabels = ALERT_REVIEW_REASON_LABELS;
  protected readonly badgeLabel = checkBadgeLabel;
  protected readonly badgeTone = checkBadgeTone;

  protected readonly groups = computed<GroupView[]>(() => {
    const checks = this.data()?.checks ?? [];
    return CHECK_GROUPS.map((group) => ({
      id: group.id,
      title: group.title,
      checks: group.controls.flatMap((control) => checks.filter((c) => c.control === control)),
    }));
  });
  protected readonly capCheck = computed(() =>
    this.data()?.checks.find((check) => check.control === 'AmountCap'),
  );
  /** Where an unauthorized load's single alert is reviewed. */
  protected readonly reviewableControl = computed(() => {
    const check = this.data()?.checks.find((c) => c.reviewable);
    return check ? LOAD_CONTROL_LABELS[check.control] : null;
  });
  protected readonly authorizationLabel = computed(() => {
    const load = this.data();
    return load ? FUEL_LOAD_AUTHORIZATION_LABELS[load.authorization] : '';
  });
  protected readonly authorizationTone = computed<StatusBadgeTone>(() =>
    this.data()?.authorization === 'Unauthorized' ? 'alert' : 'success',
  );

  protected readonly reviewId = signal<string | null>(null);
  protected readonly reopenId = signal<string | null>(null);
  protected readonly ticketTarget = signal<FuelLoad | null>(null);

  /** Returns to the list or alerts it was opened from; opened directly, the link goes to the loads. */
  protected back(event: Event): void {
    if (this.cameFromTheApp) {
      event.preventDefault();
      this.location.back();
    }
  }

  protected onAlertUpdated(): void {
    this.closeDialogs();
    this.loadResource.reload();
  }

  protected closeDialogs(): void {
    this.reviewId.set(null);
    this.reopenId.set(null);
  }

  protected onTicketAttached(): void {
    this.ticketTarget.set(null);
    this.loadResource.reload();
  }
}
