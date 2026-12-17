import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { DailySpend } from '../dashboard.model';

interface Bar {
  day: DailySpend;
  /** Height as a percentage of the highest day; purely visual scaling. */
  heightPercent: number;
}

/** Daily spend as CSS bars with a table alternative; days with an open critical alert get a marker. */
@Component({
  imports: [CurrencyPipe, DatePipe, DecimalPipe],
  selector: 'app-daily-spend-chart',
  styleUrl: './daily-spend-chart.scss',
  templateUrl: './daily-spend-chart.html',
})
export class DailySpendChart {
  readonly days = input.required<readonly DailySpend[]>();

  protected readonly bars = computed<Bar[]>(() => {
    const days = this.days();
    const highest = Math.max(0, ...days.map((day) => day.amount));
    return days.map((day) => ({
      day,
      heightPercent: highest > 0 ? (day.amount / highest) * 100 : 0,
    }));
  });
  protected readonly criticalDays = computed(
    () => this.days().filter((day) => day.hasOpenCriticalAlert).length,
  );
  protected readonly summary = computed(() => {
    const critical = this.criticalDays();
    const base = `Gráfica de barras del gasto diario de ${this.days().length} días.`;
    return critical > 0
      ? `${base} ${critical} ${critical === 1 ? 'día tiene' : 'días tienen'} una alerta crítica abierta.`
      : base;
  });
}
