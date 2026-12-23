import { Component, ElementRef, effect, input, output, viewChild } from '@angular/core';

/** Confirmation with the native `<dialog>`: focus moves in on open and back on close. */
let nextId = 0;

@Component({
  selector: 'app-confirm-dialog',
  styleUrl: './confirm-dialog.scss',
  templateUrl: './confirm-dialog.html',
})
export class ConfirmDialog {
  readonly open = input(false);
  readonly title = input.required<string>();
  readonly message = input.required<string>();
  readonly confirmLabel = input('Confirmar');
  readonly busy = input(false);
  readonly confirmed = output();
  readonly cancelled = output();

  /** A page can hold several dialogs, so each one needs its own ids. */
  private readonly id = `confirm-dialog-${nextId++}`;
  protected readonly titleId = `${this.id}-title`;
  protected readonly messageId = `${this.id}-message`;

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private returnFocus: HTMLElement | null = null;

  constructor() {
    effect(() => {
      const dialog = this.dialog().nativeElement;
      if (this.open() && !dialog.open) {
        this.returnFocus = document.activeElement as HTMLElement | null;
        dialog.showModal();
      } else if (!this.open() && dialog.open) {
        dialog.close();
        this.returnFocus?.focus();
      }
    });
  }

  protected onCancel(event: Event): void {
    event.preventDefault();
    this.cancelled.emit();
  }
}
