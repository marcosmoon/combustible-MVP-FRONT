import { Component, input, linkedSignal, output } from '@angular/core';
import { FormField, form, required, submit } from '@angular/forms/signals';
import { FormFieldWrapper } from '../../../shared/ui/form-field/form-field';
import { SaveTripRequest, Trip, TripOption } from '../trip.model';

/** Day, driver, vehicle and route of a trip. The parent saves it. */
@Component({
  imports: [FormField, FormFieldWrapper],
  selector: 'app-trip-form',
  styleUrl: './trip-form.scss',
  templateUrl: './trip-form.html',
})
export class TripForm {
  readonly trip = input<Trip | null>(null);
  readonly drivers = input<TripOption[]>([]);
  readonly vehicles = input<TripOption[]>([]);
  readonly routes = input<TripOption[]>([]);
  readonly busy = input(false);
  readonly serverErrors = input<Record<string, string[]>>({});
  readonly saved = output<SaveTripRequest>();
  readonly cancelled = output();

  private readonly value = linkedSignal<Trip | null, SaveTripRequest>({
    source: this.trip,
    computation: (trip) => ({
      date: trip?.date ?? '',
      driverId: trip?.driverId ?? '',
      vehicleId: trip?.vehicleId ?? '',
      routeId: trip?.routeId ?? '',
    }),
  });

  protected readonly form = form(this.value, (path) => {
    required(path.date, { message: 'La fecha es obligatoria.' });
    required(path.driverId, { message: 'Elige un conductor.' });
    required(path.vehicleId, { message: 'Elige un vehículo.' });
    required(path.routeId, { message: 'Elige una ruta.' });
  });

  protected errorsFor(field: string): string[] {
    return this.serverErrors()[field] ?? [];
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    await submit(this.form, async () => {
      this.saved.emit({ ...this.value() });
      return undefined;
    });
  }
}
