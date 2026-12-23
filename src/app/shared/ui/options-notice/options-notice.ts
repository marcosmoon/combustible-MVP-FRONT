import { Component, computed, input } from '@angular/core';
import { PagedResponse } from '../../models/paged-response';

/** Warns that a dropdown does not hold every record: it only reads the first page of the list. */
@Component({
  selector: 'app-options-notice',
  template: `
    @if (truncated(); as list) {
      <p class="hint" role="status">
        La lista muestra solo {{ list.items.length }} de {{ list.total }} {{ noun() }}.
      </p>
    }
  `,
})
export class OptionsNotice {
  readonly page = input<PagedResponse<unknown> | undefined>(undefined);
  readonly noun = input.required<string>();

  protected readonly truncated = computed(() => {
    const page = this.page();
    return page && page.total > page.items.length ? page : null;
  });
}
