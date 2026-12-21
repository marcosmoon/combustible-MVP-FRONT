import { DatePipe } from '@angular/common';
import { Component, ElementRef, computed, effect, input, output, viewChild } from '@angular/core';
import { buildChanges } from '../audit-changes';
import { AuditEntry, actionLabel, entityTypeLabel } from '../audit-log.model';

/**
 * Read-only modal with the field / before / after table of one change-log entry. Focus moves to
 * the close button on open and returns to the opener on close.
 */
@Component({
  imports: [DatePipe],
  selector: 'app-audit-detail-dialog',
  styleUrl: './audit-detail-dialog.scss',
  templateUrl: './audit-detail-dialog.html',
})
export class AuditDetailDialog {
  readonly entry = input<AuditEntry | null>(null);
  readonly closed = output();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private returnFocus: HTMLElement | null = null;

  protected readonly changes = computed(() => {
    const entry = this.entry();
    return entry ? buildChanges(entry.before, entry.after) : null;
  });
  protected readonly actionLabel = actionLabel;
  protected readonly entityTypeLabel = entityTypeLabel;

  constructor() {
    effect(() => {
      const dialog = this.dialog().nativeElement;
      if (this.entry() && !dialog.open) {
        this.returnFocus = document.activeElement as HTMLElement | null;
        dialog.showModal();
        dialog.querySelector<HTMLElement>('[data-initial-focus]')?.focus();
      } else if (!this.entry() && dialog.open) {
        dialog.close();
        this.returnFocus?.focus();
      }
    });
  }

  protected onCancel(event: Event): void {
    event.preventDefault();
    this.closed.emit();
  }
}
