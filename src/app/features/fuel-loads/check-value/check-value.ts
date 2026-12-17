import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { LoadCheckValue } from '../fuel-load.model';

/** One value of a control formatted by its unit (es-MX): pesos, pesos per liter, percentages, days or plain. */
@Component({
  imports: [CurrencyPipe, DecimalPipe],
  selector: 'app-check-value',
  template: `
    @switch (item().unit) {
      @case ('MXN') {
        {{ item().value | currency: 'MXN' : 'symbol-narrow' : '1.2-2' }}
      }
      @case ('MXN/L') {
        {{ item().value | currency: 'MXN' : 'symbol-narrow' : '1.3-3' }}/L
      }
      @case ('%') {
        {{ item().value | number: '1.0-2' }} %
      }
      @case ('días') {
        {{ item().value | number: '1.0-2' }} días
      }
      @default {
        {{ item().value | number: '1.2-2' }} {{ item().unit }}
      }
    }
  `,
})
export class CheckValue {
  readonly item = input.required<LoadCheckValue>();
}
