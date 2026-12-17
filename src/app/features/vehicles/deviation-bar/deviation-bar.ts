import { DecimalPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';

/** The bar spans ±50 %; a larger deviation is drawn as the end of the bar (the number is exact). */
const RANGE_PERCENT = 50;

function clamp(value: number): number {
  return Math.min(Math.abs(value), RANGE_PERCENT);
}

/**
 * Deviation of the real yield against the expected one: the center is the expected yield, a
 * negative deviation grows to the left, and the tolerance mark sits where the company tolerance ends.
 */
@Component({
  imports: [DecimalPipe],
  selector: 'app-deviation-bar',
  styleUrl: './deviation-bar.scss',
  templateUrl: './deviation-bar.html',
})
export class DeviationBar {
  readonly deviationPercent = input.required<number | null>();
  readonly toleranceMarkPercent = input.required<number>();

  /** Width of the filled part as a percentage of the whole track. */
  protected readonly fillPercent = computed(() => {
    const value = this.deviationPercent();
    return value === null ? 0 : (clamp(value) / RANGE_PERCENT) * 50;
  });
  protected readonly negative = computed(() => (this.deviationPercent() ?? 0) < 0);
  /** Distance of the tolerance mark from the center, to the left (a drop in yield). */
  protected readonly markLeftPercent = computed(
    () => 50 - (clamp(this.toleranceMarkPercent()) / RANGE_PERCENT) * 50,
  );
  protected readonly description = computed(() => {
    const value = this.deviationPercent();
    return value === null ? 'Sin datos' : `Desvío ${value.toFixed(1)} %`;
  });
}
