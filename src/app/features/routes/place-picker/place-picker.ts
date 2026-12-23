import {
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { PlaceCandidate } from '../../locations/location.model';

export interface PlaceOption {
  readonly id: string;
  readonly name: string;
}

const MIN_SEARCH_LENGTH = 3;
const SEARCH_DELAY_MS = 500;
const MAX_SAVED = 5;

/** Search box of one point of the route: saved locations first, then map results. */
@Component({
  selector: 'app-place-picker',
  styleUrl: './place-picker.scss',
  templateUrl: './place-picker.html',
})
export class PlacePicker {
  readonly inputId = input.required<string>();
  readonly label = input.required<string>();
  readonly showLabel = input(false);
  readonly selectedName = input('');
  readonly saved = input<readonly PlaceOption[]>([]);
  /** Map results for the last search; null when there is none yet. */
  readonly results = input<readonly PlaceCandidate[] | null>(null);
  readonly busy = input(false);

  readonly searched = output<string>();
  readonly savedChosen = output<string>();
  readonly placeChosen = output<PlaceCandidate>();

  protected readonly open = signal(false);
  protected readonly text = linkedSignal(() => this.selectedName());
  private readonly typed = signal('');

  protected readonly matches = computed(() => {
    const term = this.typed().trim().toLocaleLowerCase('es-MX');
    return this.saved()
      .filter((option) => option.name.toLocaleLowerCase('es-MX').includes(term))
      .slice(0, MAX_SAVED);
  });

  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected type(text: string): void {
    this.text.set(text);
    this.typed.set(text);
    this.open.set(true);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.search(), SEARCH_DELAY_MS);
  }

  protected search(): void {
    clearTimeout(this.timer);
    const term = this.typed().trim();
    if (term.length >= MIN_SEARCH_LENGTH) {
      this.searched.emit(term);
    }
  }

  protected show(): void {
    this.typed.set('');
    this.open.set(true);
  }

  protected close(): void {
    clearTimeout(this.timer);
    this.open.set(false);
    this.text.set(this.selectedName());
  }

  protected focusLeft(event: FocusEvent): void {
    const host = event.currentTarget as HTMLElement;
    if (!host.contains(event.relatedTarget as Node | null)) {
      this.close();
    }
  }

  protected chooseSaved(option: PlaceOption): void {
    this.open.set(false);
    this.text.set(option.name);
    this.savedChosen.emit(option.id);
  }

  protected choosePlace(candidate: PlaceCandidate): void {
    this.open.set(false);
    this.text.set(candidate.name);
    this.placeChosen.emit(candidate);
  }
}
