import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../../../shared/ui/icon/icon';
import { FuelLoad } from '../../fuel-loads/fuel-load.model';

/** «Últimas cargas»: the newest loads, in the order the API returns them. */
@Component({
  imports: [CurrencyPipe, DatePipe, DecimalPipe, Icon, RouterLink],
  selector: 'app-recent-loads',
  styleUrl: './recent-loads.scss',
  template: `
    @if (loads().length === 0) {
      <p class="hint">Aún no hay cargas registradas.</p>
    } @else {
      <ul>
        @for (load of loads(); track load.id) {
          <li>
            <app-icon name="fuel" />
            <a [routerLink]="['/fuel-loads', load.id]">
              <strong>{{ load.vehiclePlate ?? 'Sin vehículo' }}</strong>
              <span>
                {{ load.loadDate | date: 'dd/MM/yyyy' }} {{ load.loadTime.slice(0, 5) }} ·
                {{ load.liters | number: '1.2-2' }} L
              </span>
            </a>
            <span class="amount">{{
              load.amount | currency: 'MXN' : 'symbol-narrow' : '1.2-2'
            }}</span>
          </li>
        }
      </ul>
    }
  `,
})
export class RecentLoads {
  readonly loads = input.required<readonly FuelLoad[]>();
}
