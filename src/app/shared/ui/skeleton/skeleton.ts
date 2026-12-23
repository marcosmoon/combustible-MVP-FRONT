import { Component, computed, input } from '@angular/core';

/** Placeholder bars while data loads; screen readers hear a single «Cargando…». */
@Component({
  selector: 'app-skeleton',
  styleUrl: './skeleton.scss',
  template: `
    <p class="visually-hidden" role="status">Cargando…</p>
    @for (row of rows(); track row) {
      <div class="skeleton" aria-hidden="true"></div>
    }
  `,
})
export class Skeleton {
  readonly lines = input(3);
  protected readonly rows = computed(() => Array.from({ length: this.lines() }, (_, i) => i));
}
