import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { SelectedCompanyService } from '../../../core/selected-company/selected-company.service';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { DataTable } from '../../../shared/ui/data-table/data-table';
import {
  TableAction,
  TableActionEvent,
  TableColumn,
} from '../../../shared/ui/data-table/data-table.model';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { Driver } from '../driver.model';
import { DriversService } from '../drivers.service';

/** Texts for the warning flags the API computes; the front only shows them. */
function warnings(driver: Driver): string {
  const items: string[] = [];
  if (driver.missingCard) {
    items.push('Sin tarjeta');
  }
  if (driver.missingVehicle) {
    items.push('Sin vehículo');
  }
  if (driver.inactiveInCorporate) {
    items.push('Inactivo en la corporativa');
  }
  return items.join(', ');
}

@Component({
  imports: [ApiErrorNotice, DataTable, PageHeader, RouterLink],
  selector: 'app-driver-list',
  templateUrl: './driver-list.html',
})
export class DriverList {
  private readonly service = inject(DriversService);
  private readonly selectedCompany = inject(SelectedCompanyService);
  protected readonly title = computed(() => {
    const name = this.selectedCompany.companyName();
    return name ? `Conductores de ${name}` : 'Conductores';
  });
  private readonly router = inject(Router);

  protected readonly drivers = rxResource({
    params: () => this.selectedCompany.companyId(),
    stream: () => this.service.list(),
  });
  protected readonly rows = computed(() => (this.drivers.hasValue() ? this.drivers.value() : []));
  protected readonly failed = computed(() => this.drivers.error() !== undefined);

  protected readonly columns: TableColumn<Driver>[] = [
    { id: 'name', header: 'Conductor', value: (d) => d.name },
    { id: 'email', header: 'Correo', value: (d) => d.email },
    { id: 'cards', header: 'Tarjeta', value: (d) => d.cardNumbers.join(', ') || null },
    { id: 'vehicle', header: 'Vehículo habitual', value: (d) => d.vehiclePlate },
    { id: 'warnings', header: 'Avisos', value: (d) => warnings(d) || null },
  ];
  protected readonly actions: TableAction<Driver>[] = [
    { id: 'vehicle', label: 'Asignar vehículo' },
  ];
  protected readonly trackById = (driver: Driver): string => driver.id;

  protected onAction(event: TableActionEvent<Driver>): void {
    if (event.actionId === 'vehicle') {
      void this.router.navigate(['/drivers', event.row.id]);
    }
  }
}
