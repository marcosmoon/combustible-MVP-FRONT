import { Component, input } from '@angular/core';

/** Text label with a tinted background; the meaning is always in the text, never only the color. */
@Component({
  selector: 'app-status-badge',
  styleUrl: './status-badge.scss',
  template: '{{ label() }}',
})
export class StatusBadge {
  readonly label = input.required<string>();
}
