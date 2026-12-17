import { Component, input } from '@angular/core';

export type StatusBadgeTone = 'alert' | 'info';

/** Text label with a tinted background; the meaning is always in the text, never only the color. */
@Component({
  selector: 'app-status-badge',
  host: { '[class.status-badge--info]': "tone() === 'info'" },
  styleUrl: './status-badge.scss',
  template: '{{ label() }}',
})
export class StatusBadge {
  readonly label = input.required<string>();
  /** `info` is the neutral tone, used for low severity alerts. */
  readonly tone = input<StatusBadgeTone>('alert');
}
