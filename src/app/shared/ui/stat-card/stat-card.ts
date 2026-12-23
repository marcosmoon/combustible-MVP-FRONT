import { Component, input } from '@angular/core';
import { Icon, IconName } from '../icon/icon';

/** One KPI of a `<dl>`: put it on a `div` and project the already formatted value. */
@Component({
  imports: [Icon],
  selector: 'div[app-stat-card]',
  host: { class: 'kpi', '[class.kpi--critical]': 'critical()' },
  styleUrl: './stat-card.scss',
  template: `
    <dt><app-icon [name]="icon()" /> {{ label() }}</dt>
    <dd><ng-content /></dd>
  `,
})
export class StatCard {
  readonly label = input.required<string>();
  readonly icon = input.required<IconName>();
  readonly critical = input(false);
}
