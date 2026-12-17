import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import {
  FUEL_LOAD_EVALUATION_LABELS,
  FUEL_LOAD_LINK_LABELS,
  FuelLoad,
  LOAD_CHECK_RESULT_LABELS,
  LOAD_CONTROL_LABELS,
} from '../fuel-load.model';

@Component({
  imports: [CurrencyPipe, DatePipe, DecimalPipe, StatusBadge],
  selector: 'app-fuel-load-result',
  styleUrl: './fuel-load-result.scss',
  templateUrl: './fuel-load-result.html',
})
export class FuelLoadResult {
  readonly load = input.required<FuelLoad>();
  readonly again = output<void>();
  protected readonly controlLabels = LOAD_CONTROL_LABELS;
  protected readonly resultLabels = LOAD_CHECK_RESULT_LABELS;
  protected readonly evaluationLabel = computed(
    () => FUEL_LOAD_EVALUATION_LABELS[this.load().evaluation],
  );
  protected readonly linkLabel = computed(() => FUEL_LOAD_LINK_LABELS[this.load().loadLink]);
}
