import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { SelectedCompanyService } from '../../../core/selected-company/selected-company.service';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { toSaveError } from '../../../shared/api-error-notice/save-error';
import { ConfirmDialog } from '../../../shared/ui/confirm-dialog/confirm-dialog';
import { DataTable } from '../../../shared/ui/data-table/data-table';
import {
  TableAction,
  TableActionEvent,
  TableColumn,
} from '../../../shared/ui/data-table/data-table.model';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { Driver, DriverAppAccess } from '../driver.model';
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
    items.push('Inactivo en el sistema corporativo');
  }
  return items.join(', ');
}

const GRANT_ERROR = 'No se pudo dar acceso a la app. Intenta de nuevo.';
const REVOKE_ERROR = 'No se pudo quitar el acceso. Intenta de nuevo.';

interface CreatedAccess extends DriverAppAccess {
  readonly name: string;
}

@Component({
  imports: [ApiErrorNotice, ConfirmDialog, DataTable, PageHeader, RouterLink],
  selector: 'app-driver-list',
  host: { '(window:beforeunload)': 'onBeforeUnload($event)' },
  styleUrl: './driver-list.scss',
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
    { id: 'card', header: 'Tarjeta', value: (d) => d.cardNumber },
    { id: 'vehicle', header: 'Vehículo habitual', value: (d) => d.vehiclePlate },
    { id: 'app', header: 'App', value: (d) => (d.hasAppAccess ? 'Con acceso' : 'Sin acceso') },
    { id: 'warnings', header: 'Avisos', value: (d) => warnings(d) || null },
  ];
  protected readonly actions: TableAction<Driver>[] = [
    { id: 'vehicle', label: 'Asignar vehículo y tarjeta' },
    {
      id: 'grant',
      label: 'Dar acceso a la app',
      // One password at a time: it cannot be shown again.
      visible: (d) => !d.hasAppAccess && d.email !== null && this.created() === null,
      disabled: () => this.busy(),
    },
    { id: 'revoke', label: 'Quitar acceso', variant: 'danger', visible: (d) => d.hasAppAccess },
  ];

  /** Belongs to the company on screen: changing it drops the password and any pending action. */
  protected readonly created = linkedSignal<string | null, CreatedAccess | null>({
    source: () => this.selectedCompany.companyId(),
    computation: () => null,
  });
  protected readonly toRevoke = linkedSignal<string | null, Driver | null>({
    source: () => this.selectedCompany.companyId(),
    computation: () => null,
  });
  protected readonly accessError = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly copied = signal(false);
  protected readonly leaving = signal(false);
  private answerLeave: ((leave: boolean) => void) | null = null;
  protected readonly trackById = (driver: Driver): string => driver.id;

  protected onAction(event: TableActionEvent<Driver>): void {
    if (event.actionId === 'vehicle') {
      void this.router.navigate(['/drivers', event.row.id]);
    } else if (event.actionId === 'grant') {
      this.grant(event.row);
    } else if (event.actionId === 'revoke') {
      this.accessError.set(null);
      this.toRevoke.set(event.row);
    }
  }

  protected confirmRevoke(): void {
    const driver = this.toRevoke();
    if (driver === null) {
      return;
    }
    this.busy.set(true);
    this.service.revokeAppAccess(driver.id).subscribe({
      next: () => {
        this.busy.set(false);
        this.toRevoke.set(null);
        this.drivers.reload();
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.toRevoke.set(null);
        this.accessError.set(toSaveError(error, [], REVOKE_ERROR).message);
      },
    });
  }

  protected async copyPassword(password: string): Promise<void> {
    await navigator.clipboard.writeText(password);
    this.copied.set(true);
  }

  /** The temporary password cannot be shown again: leaving before sharing it must be on purpose. */
  canLeave(): boolean | Promise<boolean> {
    if (this.created() === null) {
      return true;
    }
    this.answerLeave?.(false);
    this.leaving.set(true);
    return new Promise((resolve) => (this.answerLeave = resolve));
  }

  protected resolveLeave(leave: boolean): void {
    this.leaving.set(false);
    this.answerLeave?.(leave);
    this.answerLeave = null;
  }

  protected onBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.created() !== null) {
      event.preventDefault();
    }
  }

  private grant(driver: Driver): void {
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    this.accessError.set(null);
    this.service.grantAppAccess(driver.id).subscribe({
      next: (access) => {
        this.busy.set(false);
        this.copied.set(false);
        this.created.set({ ...access, name: driver.name });
        this.drivers.reload();
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.accessError.set(toSaveError(error, [], GRANT_ERROR).message);
      },
    });
  }
}
