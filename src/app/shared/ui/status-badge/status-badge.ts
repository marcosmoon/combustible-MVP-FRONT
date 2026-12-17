import { Component, input } from '@angular/core';

export type StatusBadgeTone = 'alert' | 'info' | 'warning' | 'success';

/** Text label with a tinted background; the meaning is always in the text, never only the color. */
@Component({
  selector: 'app-status-badge',
  host: {
    '[class.status-badge--info]': "tone() === 'info'",
    '[class.status-badge--warning]': "tone() === 'warning'",
    '[class.status-badge--success]': "tone() === 'success'",
  },
  styleUrl: './status-badge.scss',
  template: '{{ label() }}',
})
export class StatusBadge {
  readonly label = input.required<string>();
  /** `info` is the neutral tone; `warning` and `success` complete the risk scale (the text always says the state). */
  readonly tone = input<StatusBadgeTone>('alert');
}
