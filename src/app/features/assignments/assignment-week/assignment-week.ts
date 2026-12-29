import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Observable } from 'rxjs';
import { SelectedCompanyService } from '../../../core/selected-company/selected-company.service';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { toSaveError } from '../../../shared/api-error-notice/save-error';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { ConfirmDialog } from '../../../shared/ui/confirm-dialog/confirm-dialog';
import { OptionsNotice } from '../../../shared/ui/options-notice/options-notice';
import { Reveal } from '../../../shared/ui/reveal/reveal';
import { RoutesService } from '../../routes/routes.service';
import { TripForm } from '../../trips/trip-form/trip-form';
import { SaveTripRequest, TripOption, WeekCell, WeekDriver } from '../../trips/trip.model';
import { TripsService } from '../../trips/trips.service';
import { vehicleLabel } from '../../vehicles/vehicle.model';
import { VehiclesService } from '../../vehicles/vehicles.service';

const OPTIONS_SIZE = 100;
const DEFAULT_ERROR = 'No se pudo guardar la asignación. Intenta de nuevo.';
const FIELDS = ['date', 'driverId', 'vehicleId', 'routeId'];
const DAY_MS = 86_400_000;
const WEEKDAYS = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];

interface Editing {
  driver: WeekDriver;
  cell: WeekCell;
}

/** `YYYY-MM-DD` of the day in Mexico City, so «hoy» does not depend on the browser zone. */
function mexicoToday(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(new Date());
}

function shift(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

function dayLabel(date: string): string {
  const parsed = new Date(`${date}T00:00:00Z`);
  const weekday = WEEKDAYS[(parsed.getUTCDay() + 6) % 7];
  return `${weekday} ${parsed.getUTCDate()}`;
}

function rangeLabel(from: string, to: string): string {
  const format = new Intl.DateTimeFormat('es-MX', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
  return `${format.format(new Date(`${from}T00:00:00Z`))} – ${format.format(new Date(`${to}T00:00:00Z`))}`;
}

/** Table of the week: one row per driver, one cell per day with the vehicle and route; a click edits the cell. */
@Component({
  imports: [ApiErrorNotice, ConfirmDialog, OptionsNotice, PageHeader, Reveal, TripForm],
  selector: 'app-assignment-week',
  styleUrl: './assignment-week.scss',
  templateUrl: './assignment-week.html',
})
export class AssignmentWeek {
  private readonly service = inject(TripsService);
  private readonly vehiclesService = inject(VehiclesService);
  private readonly routesService = inject(RoutesService);
  private readonly selectedCompany = inject(SelectedCompanyService);

  protected readonly today = mexicoToday();
  protected readonly date = linkedSignal({
    source: () => this.selectedCompany.companyId(),
    computation: () => mexicoToday(),
  });
  protected readonly editing = linkedSignal<
    { companyId: string | null; date: string },
    Editing | null
  >({
    source: () => ({ companyId: this.selectedCompany.companyId(), date: this.date() }),
    computation: () => null,
  });
  protected readonly saving = signal(false);
  protected readonly saveError = signal<string | null>(null);
  protected readonly fieldErrors = signal<Record<string, string[]>>({});

  protected readonly week = rxResource({
    params: () => ({ date: this.date(), companyId: this.selectedCompany.companyId() }),
    stream: ({ params }) => this.service.week(params.date),
  });
  protected readonly failed = computed(() => this.week.error() !== undefined);
  protected readonly data = computed(() => (this.week.hasValue() ? this.week.value() : undefined));
  protected readonly range = computed(() => {
    const week = this.data();
    return week ? rangeLabel(week.from, week.to) : '';
  });
  protected readonly headers = computed(() => {
    const from = this.data()?.from;
    return from
      ? Array.from({ length: 7 }, (_, i) => {
          const date = shift(from, i);
          return { date, label: dayLabel(date) };
        })
      : [];
  });

  protected readonly vehicles = rxResource({
    params: () => ({ companyId: this.selectedCompany.companyId() }),
    stream: () => this.vehiclesService.list({ page: 1, pageSize: OPTIONS_SIZE }),
  });
  protected readonly routes = rxResource({
    params: () => ({ companyId: this.selectedCompany.companyId() }),
    stream: () => this.routesService.list({ page: 1, pageSize: OPTIONS_SIZE }),
  });
  protected readonly vehicleOptions = computed<TripOption[]>(() =>
    this.vehicles.hasValue()
      ? this.vehicles
          .value()
          .items.filter((v) => v.active)
          .map((v) => ({ id: v.id, name: vehicleLabel(v) }))
      : [],
  );
  protected readonly routeOptions = computed<TripOption[]>(() =>
    this.routes.hasValue()
      ? this.routes
          .value()
          .items.filter((r) => r.active)
          .map((r) => ({ id: r.id, name: r.name }))
      : [],
  );
  protected readonly driverOptions = computed<TripOption[]>(() =>
    (this.data()?.drivers ?? []).map((d) => ({ id: d.driverId, name: d.driverName })),
  );
  protected readonly preset = computed<Partial<SaveTripRequest> | null>(() => {
    const editing = this.editing();
    return editing
      ? {
          date: editing.cell.date,
          driverId: editing.driver.driverId,
          vehicleId: editing.cell.vehicleId ?? editing.driver.usualVehicleId ?? '',
          routeId: editing.cell.routeId ?? '',
        }
      : null;
  });

  protected move(weeks: number): void {
    this.date.set(shift(this.date(), weeks * 7));
  }

  protected goToday(): void {
    this.date.set(mexicoToday());
  }

  protected edit(driver: WeekDriver, cell: WeekCell): void {
    this.saveError.set(null);
    this.fieldErrors.set({});
    this.editing.set({ driver, cell });
  }

  protected close(): void {
    this.editing.set(null);
  }

  protected cellLabel(driver: WeekDriver, cell: WeekCell): string {
    return cell.assignmentId
      ? `Editar asignación de ${driver.driverName} el ${cell.date}: ${cell.vehiclePlate}, ${cell.routeName}`
      : `Asignar a ${driver.driverName} el ${cell.date}`;
  }

  protected save(request: SaveTripRequest): void {
    const editing = this.editing();
    if (!editing) {
      return;
    }
    const id = editing.cell.assignmentId;
    this.run(id ? this.service.update(id, request) : this.service.create(request));
  }

  /** Freeing deletes the assignment, so it asks first. */
  protected readonly confirmingFree = linkedSignal<Editing | null, boolean>({
    source: this.editing,
    computation: () => false,
  });

  protected free(): void {
    this.confirmingFree.set(false);
    const id = this.editing()?.cell.assignmentId;
    if (id) {
      this.run(this.service.remove(id));
    }
  }

  private run(request: Observable<unknown>): void {
    if (this.saving()) {
      return;
    }
    this.saving.set(true);
    this.saveError.set(null);
    this.fieldErrors.set({});
    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.editing.set(null);
        this.week.reload();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        const result = toSaveError(error, FIELDS, DEFAULT_ERROR);
        this.fieldErrors.set(result.fieldErrors);
        this.saveError.set(result.message);
      },
    });
  }
}
