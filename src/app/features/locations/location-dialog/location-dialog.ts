import {
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormField, form, maxLength, required, submit } from '@angular/forms/signals';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { FormFieldWrapper } from '../../../shared/ui/form-field/form-field';
import {
  MAX_LOCATION_ADDRESS_LENGTH,
  MAX_LOCATION_AREA_LENGTH,
  MAX_LOCATION_NAME_LENGTH,
  PlaceCandidate,
  SaveLocationRequest,
} from '../location.model';
import { LocationsService } from '../locations.service';
import { Place, PlaceSearch } from '../place-search/place-search';

interface LocationDialogValue {
  name: string;
  state: string;
  municipality: string;
  address: string;
}

const EMPTY_VALUE: LocationDialogValue = { name: '', state: '', municipality: '', address: '' };

function orNull(text: string): string | null {
  const trimmed = text.trim();
  return trimmed === '' ? null : trimmed;
}

/**
 * Small modal with the location fields. It does not call the API: the parent saves the
 * request and feeds back `busy`, `errorMessage` and `serverErrors`. Focus moves to the name
 * on open and returns to the opener on close.
 */
@Component({
  imports: [ApiErrorNotice, FormField, FormFieldWrapper, PlaceSearch],
  selector: 'app-location-dialog',
  styleUrl: './location-dialog.scss',
  templateUrl: './location-dialog.html',
})
export class LocationDialog {
  readonly open = input(false);
  readonly busy = input(false);
  readonly errorMessage = input<string | null>(null);
  readonly serverErrors = input<Record<string, string[]>>({});
  readonly submitted = output<SaveLocationRequest>();
  readonly cancelled = output();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private returnFocus: HTMLElement | null = null;
  private readonly service = inject(LocationsService);

  protected readonly value = signal<LocationDialogValue>({ ...EMPTY_VALUE });
  private readonly states = rxResource({ stream: () => this.service.states() });
  /** The saved text stays selectable even when it is not in the catalog. */
  protected readonly stateOptions = computed(() => {
    const catalog = this.states.hasValue() ? this.states.value() : [];
    const current = this.value().state;
    return current && !catalog.includes(current) ? [current, ...catalog] : catalog;
  });

  protected readonly place = signal<Place | null>(null);
  protected readonly form = form(this.value, (path) => {
    required(path.name);
    maxLength(path.name, MAX_LOCATION_NAME_LENGTH, { message: 'Máximo 150 caracteres.' });
    maxLength(path.state, MAX_LOCATION_AREA_LENGTH, { message: 'Máximo 100 caracteres.' });
    maxLength(path.municipality, MAX_LOCATION_AREA_LENGTH, { message: 'Máximo 100 caracteres.' });
    maxLength(path.address, MAX_LOCATION_ADDRESS_LENGTH, { message: 'Máximo 250 caracteres.' });
  });

  constructor() {
    effect(() => {
      const dialog = this.dialog().nativeElement;
      if (this.open() && !dialog.open) {
        this.returnFocus = document.activeElement as HTMLElement | null;
        this.value.set({ ...EMPTY_VALUE });
        this.form().reset();
        this.place.set(null);
        dialog.showModal();
        dialog.querySelector<HTMLElement>('#nl-name')?.focus();
      } else if (!this.open() && dialog.open) {
        dialog.close();
        this.returnFocus?.focus();
      }
    });
  }

  protected choose({ name, address, latitude, longitude, placeId }: PlaceCandidate): void {
    this.place.set({ latitude, longitude, placeId });
    this.value.update((current) => ({
      ...current,
      name: current.name.trim() || name,
      address: address?.slice(0, MAX_LOCATION_ADDRESS_LENGTH) ?? current.address,
    }));
  }

  protected errorsFor(field: string): string[] {
    return this.serverErrors()[field] ?? [];
  }

  protected onCancel(event: Event): void {
    event.preventDefault();
    this.cancelled.emit();
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    if (this.busy()) {
      return;
    }
    await submit(this.form, async () => {
      const value = this.value();
      this.submitted.emit({
        name: value.name.trim(),
        state: orNull(value.state),
        municipality: orNull(value.municipality),
        address: orNull(value.address),
        ...this.place(),
      });
      return undefined;
    });
  }
}
