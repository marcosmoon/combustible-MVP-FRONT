import { StatusBadgeTone } from '../../shared/ui/status-badge/status-badge';
import {
  ALERT_REVIEW_REASON_LABELS,
  ALERT_REVIEW_STATUS_LABELS,
  LOAD_CONTROL_LABELS,
  LoadCheckSeverity,
} from '../fuel-loads/fuel-load.model';
import { AlertItem } from './alert.model';

const UNAUTHORIZED_LABEL = 'Carga no autorizada';

export const SEVERITY_TONES: Readonly<Record<LoadCheckSeverity, StatusBadgeTone>> = {
  Critical: 'alert',
  Medium: 'warning',
  Low: 'info',
};

export function alertName(alert: AlertItem): string {
  return alert.unauthorized ? UNAUTHORIZED_LABEL : LOAD_CONTROL_LABELS[alert.control];
}

export function alertControlLabel(alert: AlertItem): string {
  if (alert.unauthorized) {
    return `${UNAUTHORIZED_LABEL}: ${alert.reasons.map((r) => LOAD_CONTROL_LABELS[r]).join(', ')}`;
  }
  return alert.informative ? `${alertName(alert)} (Informativo)` : alertName(alert);
}

export function alertStatusLabel(alert: AlertItem): string {
  if (alert.status !== 'Reviewed') {
    return ALERT_REVIEW_STATUS_LABELS.Open;
  }
  if (!alert.reviewReason) {
    return ALERT_REVIEW_STATUS_LABELS.Reviewed;
  }
  const reason = ALERT_REVIEW_REASON_LABELS[alert.reviewReason];
  return `${ALERT_REVIEW_STATUS_LABELS.Reviewed} · ${reason}`;
}
