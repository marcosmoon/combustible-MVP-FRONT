import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { StatusBadge, StatusBadgeTone } from '../../../shared/ui/status-badge/status-badge';
import {
  FUEL_LOAD_AUTHORIZATION_LABELS,
  FUEL_LOAD_EVALUATION_LABELS,
  FUEL_LOAD_LINK_LABELS,
  FuelLoad,
  LOAD_CHECK_ORIGIN_LABELS,
  LOAD_CHECK_RESULT_LABELS,
  LOAD_CHECK_SEVERITY_LABELS,
  LOAD_CONTROL_LABELS,
  LoadCheck,
  LoadCheckValue,
} from '../fuel-load.model';

@Component({
  imports: [CurrencyPipe, DatePipe, DecimalPipe, StatusBadge],
  selector: 'app-fuel-load-result',
  styleUrl: './fuel-load-result.scss',
  templateUrl: './fuel-load-result.html',
})
export class FuelLoadResult {
  readonly load = input.required<FuelLoad>();
  /** A preview shows the same data as a saved load, without the saved heading or the repeat button. */
  readonly preview = input(false);
  readonly again = output<void>();
  /** Asks the host to open the attach ticket dialog; the host saves and feeds the updated load back. */
  readonly attachTicket = output<void>();
  protected readonly controlLabels = LOAD_CONTROL_LABELS;
  protected readonly originLabels = LOAD_CHECK_ORIGIN_LABELS;

  /** An alert shows its severity in the badge text, not only through color. */
  protected badgeLabel(check: LoadCheck): string {
    const result = LOAD_CHECK_RESULT_LABELS[check.result];
    return check.result === 'Alert' && check.severity
      ? `${result} · ${LOAD_CHECK_SEVERITY_LABELS[check.severity]}`
      : result;
  }

  /** Low severity alerts use the neutral tone; the text still carries the severity. */
  protected badgeTone(check: LoadCheck): StatusBadgeTone {
    return check.result === 'Alert' && check.severity === 'Low' ? 'info' : 'alert';
  }

  /** Prices per liter keep the three decimals the ticket carries, day counts are whole numbers; every other value shows two. */
  protected valueFormat(item: LoadCheckValue): string {
    if (item.unit === 'MXN/L') {
      return '1.3-3';
    }
    return item.unit === 'días' ? '1.0-0' : '1.2-2';
  }

  protected readonly authorizationLabel = computed(
    () => FUEL_LOAD_AUTHORIZATION_LABELS[this.load().authorization],
  );
  /** An unauthorized load uses the error tone; an authorized one the neutral tone. */
  protected readonly authorizationTone = computed<StatusBadgeTone>(() =>
    this.load().authorization === 'Unauthorized' ? 'alert' : 'info',
  );
  protected readonly evaluationLabel = computed(
    () => FUEL_LOAD_EVALUATION_LABELS[this.load().evaluation],
  );
  protected readonly linkLabel = computed(() => FUEL_LOAD_LINK_LABELS[this.load().loadLink]);
}
