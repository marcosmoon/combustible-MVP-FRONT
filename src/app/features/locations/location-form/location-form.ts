import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormField, form, maxLength, required, submit } from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { toSaveError } from '../../../shared/api-error-notice/save-error';
import { FormFieldWrapper } from '../../../shared/ui/form-field/form-field';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import {
  LOCATION_FIELDS,
  Location,
  PlaceCandidate,
  MAX_LOCATION_ADDRESS_LENGTH,
  MAX_LOCATION_AREA_LENGTH,
  MAX_LOCATION_NAME_LENGTH,
  SaveLocationRequest,
} from '../location.model';
import { LocationsService } from '../locations.service';

interface LocationFormValue {
  name: string;
  state: string;
  municipality: string;
  address: string;
}

type Place = Pick<PlaceCandidate, 'latitude' | 'longitude'> & { placeId: string | null };

const EMPTY_VALUE: LocationFormValue = { name: '', state: '', municipality: '', address: '' };
const DEFAULT_ERROR = 'No se pudo guardar la ubicación. Intenta de nuevo.';
const SEARCH_ERROR = 'No se pudo buscar la dirección. Intenta de nuevo.';
const MIN_SEARCH_LENGTH = 3;
const LIST_URL = '/locations';

function toFormValue(location: Location): LocationFormValue {
  return {
    name: location.name,
    state: location.state ?? '',
    municipality: location.municipality ?? '',
    address: location.address ?? '',
  };
}

/** Coordinates of the chosen place; kept apart from the typed fields. */
function toPlace(location: Location | null): Place | null {
  return location && location.latitude != null && location.longitude != null
    ? {
        latitude: location.latitude,
        longitude: location.longitude,
        placeId: location.placeId ?? null,
      }
    : null;
}

function orNull(text: string): string | null {
  const trimmed = text.trim();
  return trimmed === '' ? null : trimmed;
}

@Component({
  imports: [ApiErrorNotice, FormField, FormFieldWrapper, PageHeader, RouterLink],
  selector: 'app-location-form',
  styleUrl: './location-form.scss',
  templateUrl: './location-form.html',
})
export class LocationForm {
  private readonly service = inject(LocationsService);
  private readonly router = inject(Router);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id');

  protected readonly isEdit = this.id !== null;
  protected readonly listUrl = LIST_URL;

  protected readonly existing = rxResource({
    params: () => this.id ?? undefined,
    stream: ({ params }) => this.service.get(params),
  });

  private readonly existingLocation = computed(() =>
    this.existing.hasValue() ? this.existing.value() : null,
  );
  protected readonly loadFailed = computed(() => this.existing.error() !== undefined);
  protected readonly saveError = signal<string | null>(null);
  protected readonly serverErrors = signal<Record<string, string[]>>({});

  private readonly value = linkedSignal<Location | null, LocationFormValue>({
    source: this.existingLocation,
    computation: (location) => (location ? toFormValue(location) : { ...EMPTY_VALUE }),
  });

  protected readonly form = form(this.value, (path) => {
    required(path.name);
    maxLength(path.name, MAX_LOCATION_NAME_LENGTH, { message: 'Máximo 150 caracteres.' });
    maxLength(path.state, MAX_LOCATION_AREA_LENGTH, { message: 'Máximo 100 caracteres.' });
    maxLength(path.municipality, MAX_LOCATION_AREA_LENGTH, { message: 'Máximo 100 caracteres.' });
    maxLength(path.address, MAX_LOCATION_ADDRESS_LENGTH, { message: 'Máximo 250 caracteres.' });
  });

  protected readonly place = linkedSignal<Location | null, Place | null>({
    source: this.existingLocation,
    computation: toPlace,
  });
  protected readonly candidates = signal<PlaceCandidate[] | null>(null);
  protected readonly searching = signal(false);
  protected readonly searchError = signal<string | null>(null);

  protected search(text: string): void {
    const query = text.trim();
    if (query.length < MIN_SEARCH_LENGTH || this.searching()) {
      return;
    }
    this.searching.set(true);
    this.searchError.set(null);
    this.service.search(query).subscribe({
      next: (candidates) => {
        this.searching.set(false);
        this.candidates.set(candidates);
      },
      error: (error: unknown) => {
        this.searching.set(false);
        this.candidates.set(null);
        this.searchError.set(toSaveError(error, [], SEARCH_ERROR).message ?? SEARCH_ERROR);
      },
    });
  }

  protected choose(candidate: PlaceCandidate): void {
    this.place.set({
      latitude: candidate.latitude,
      longitude: candidate.longitude,
      placeId: candidate.placeId,
    });
    this.value.update((current) => ({
      ...current,
      name: current.name.trim() || candidate.name,
      address: candidate.address?.slice(0, MAX_LOCATION_ADDRESS_LENGTH) ?? current.address,
    }));
    this.candidates.set(null);
  }

  protected errorsFor(field: string): string[] {
    return this.serverErrors()[field] ?? [];
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.saveError.set(null);
    this.serverErrors.set({});
    await submit(this.form, async () => {
      try {
        await firstValueFrom(this.save());
        await this.router.navigateByUrl(LIST_URL);
      } catch (error) {
        const result = toSaveError(error, LOCATION_FIELDS, DEFAULT_ERROR);
        this.serverErrors.set(result.fieldErrors);
        this.saveError.set(result.message);
      }
      return undefined;
    });
  }

  private save() {
    const value = this.value();
    const body: SaveLocationRequest = {
      name: value.name.trim(),
      state: orNull(value.state),
      municipality: orNull(value.municipality),
      address: orNull(value.address),
      ...this.place(),
    };
    return this.id !== null ? this.service.update(this.id, body) : this.service.create(body);
  }
}
