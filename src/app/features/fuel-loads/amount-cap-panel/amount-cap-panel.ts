import { CurrencyPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { CheckValue } from '../check-value/check-value';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { checkBadgeLabel, checkBadgeTone } from '../check-display';
import { LOAD_CHECK_ORIGIN_LABELS, LoadCheck, LoadCheckValue } from '../fuel-load.model';

/** Names the API gives to the values of the `AmountCap` check, in the order of the calculation. */
const STEP_NAMES = [
  'Distancia esperada',
  'Rendimiento',
  'Capacidad del tanque',
  'Litros esperados',
  'Precio de referencia',
  'Margen',
  'Monto tope',
] as const;

/** «Cálculo del monto tope» step by step; every number comes from the saved `AmountCap` check. */
@Component({
  imports: [CheckValue, CurrencyPipe, StatusBadge],
  selector: 'app-amount-cap-panel',
  styleUrl: './amount-cap-panel.scss',
  templateUrl: './amount-cap-panel.html',
})
export class AmountCapPanel {
  readonly check = input.required<LoadCheck>();
  readonly amount = input.required<number>();
  readonly amountCap = input.required<number | null>();

  protected readonly originLabels = LOAD_CHECK_ORIGIN_LABELS;
  protected readonly steps = computed<LoadCheckValue[]>(() => {
    const values = this.check().values;
    return STEP_NAMES.flatMap((name) => values.filter((value) => value.name === name));
  });
  protected readonly cap = computed(
    () =>
      this.amountCap() ?? this.check().values.find((v) => v.name === 'Monto tope')?.value ?? null,
  );
  /** The comparison symbol follows the saved result of the control, it is not recomputed here. */
  protected readonly comparison = computed(() => {
    switch (this.check().result) {
      case 'Passed':
        return '≤';
      case 'Alert':
        return '>';
      default:
        return null;
    }
  });
  protected readonly badgeLabel = computed(() => checkBadgeLabel(this.check()));
  protected readonly badgeTone = computed(() => checkBadgeTone(this.check()));
}
