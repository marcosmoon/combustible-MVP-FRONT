import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { FuelLoad } from '../fuel-load.model';

@Component({
  imports: [CurrencyPipe, DatePipe, DecimalPipe],
  selector: 'app-fuel-load-result',
  styleUrl: './fuel-load-result.scss',
  templateUrl: './fuel-load-result.html',
})
export class FuelLoadResult {
  readonly load = input.required<FuelLoad>();
  readonly again = output<void>();
}
