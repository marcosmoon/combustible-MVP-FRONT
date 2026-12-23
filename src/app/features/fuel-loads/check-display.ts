import { StatusBadgeTone } from '../../shared/ui/status-badge/status-badge';
import {
  LOAD_CHECK_RESULT_LABELS,
  LOAD_CHECK_SEVERITY_LABELS,
  FuelLoadEvaluation,
  LoadCheck,
  LoadControl,
} from './fuel-load.model';

export interface CheckGroup {
  readonly id: 'validation' | 'authorization' | 'reconciliation' | 'ticket';
  readonly title: string;
  readonly controls: readonly LoadControl[];
}

/** Stages of the 14 controls (spec 04); the detail shows each check under its stage. */
export const CHECK_GROUPS: readonly CheckGroup[] = [
  { id: 'validation', title: 'Validación previa', controls: ['Identity', 'Gps', 'OdometerPhoto'] },
  { id: 'authorization', title: 'Autorización', controls: ['AmountCap'] },
  {
    id: 'reconciliation',
    title: 'Reconciliación',
    controls: [
      'TankCapacity',
      'OdometerConsistency',
      'ActualYield',
      'FuelPrice',
      'Splitting',
      'Schedule',
      'ExpectedConsumption',
    ],
  },
  {
    id: 'ticket',
    title: 'Ticket y CFDI',
    controls: ['TicketDuplicate', 'TicketAmount', 'TicketDeadline'],
  },
];

export const EVALUATION_TONES: Readonly<Record<FuelLoadEvaluation, StatusBadgeTone>> = {
  Passed: 'success',
  Alert: 'alert',
  NotEvaluated: 'info',
};

/** The symbol and the text carry the result; the color is only a reinforcement. */
export function checkBadgeLabel(check: LoadCheck): string {
  switch (check.result) {
    case 'Passed':
      return `✓ ${LOAD_CHECK_RESULT_LABELS.Passed}`;
    case 'NotEvaluated':
      return `– ${LOAD_CHECK_RESULT_LABELS.NotEvaluated}`;
    case 'Alert':
      return check.severity
        ? `! ${LOAD_CHECK_RESULT_LABELS.Alert} · ${LOAD_CHECK_SEVERITY_LABELS[check.severity]}`
        : `! ${LOAD_CHECK_RESULT_LABELS.Alert}`;
  }
}

export function checkBadgeTone(check: LoadCheck): StatusBadgeTone {
  if (check.result === 'Passed') {
    return 'success';
  }
  if (check.result === 'NotEvaluated') {
    return 'info';
  }
  if (check.severity === 'Low') {
    return 'info';
  }
  return check.severity === 'Medium' ? 'warning' : 'alert';
}
