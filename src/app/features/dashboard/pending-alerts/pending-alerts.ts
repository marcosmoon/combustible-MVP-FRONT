import { DatePipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import {
  SEVERITY_TONES,
  alertControlLabel,
  alertName,
  alertStatusLabel,
} from '../../alerts/alert-labels';
import { AlertItem } from '../../alerts/alert.model';
import { LOAD_CHECK_SEVERITY_LABELS } from '../../fuel-loads/fuel-load.model';

/** «Alertas por revisar»: the first alerts in the order the API returns them, open ones first. */
@Component({
  imports: [DatePipe, RouterLink, StatusBadge],
  selector: 'app-pending-alerts',
  styleUrl: './pending-alerts.scss',
  templateUrl: './pending-alerts.html',
})
export class PendingAlerts {
  readonly alerts = input.required<readonly AlertItem[]>();
  readonly review = output<string>();
  readonly reopen = output<string>();

  protected readonly severityLabels = LOAD_CHECK_SEVERITY_LABELS;
  protected readonly severityTones = SEVERITY_TONES;
  protected readonly name = alertName;
  protected readonly controlLabel = alertControlLabel;
  protected readonly statusLabel = alertStatusLabel;
}
