import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { FUEL_LOAD_LINK_LABELS, FuelLoad } from '../fuel-load.model';

@Component({
  imports: [CurrencyPipe, DatePipe, DecimalPipe, StatusBadge],
  selector: 'app-fuel-load-result',
  styleUrl: './fuel-load-result.scss',
  templateUrl: './fuel-load-result.html',
})
export class FuelLoadResult {
  readonly load = input.required<FuelLoad>();
  readonly again = output<void>();
  protected readonly linkLabel = computed(() => FUEL_LOAD_LINK_LABELS[this.load().loadLink]);
}
