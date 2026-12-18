import { Component, inject, input, output, signal } from '@angular/core';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { toSaveError } from '../../../shared/api-error-notice/save-error';
import { PlaceCandidate } from '../location.model';
import { LocationsService } from '../locations.service';

export type Place = Pick<PlaceCandidate, 'latitude' | 'longitude'> & { placeId: string | null };

const SEARCH_ERROR = 'No se pudo buscar la dirección. Intenta de nuevo.';
const MIN_SEARCH_LENGTH = 3;

/** Address search that gives a location its coordinates. */
@Component({
  imports: [ApiErrorNotice],
  selector: 'app-place-search',
  styleUrl: './place-search.scss',
  templateUrl: './place-search.html',
})
export class PlaceSearch {
  private readonly service = inject(LocationsService);

  readonly inputId = input.required<string>();
  readonly place = input<Place | null>(null);
  readonly chosen = output<PlaceCandidate>();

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
    this.candidates.set(null);
    this.chosen.emit(candidate);
  }
}
