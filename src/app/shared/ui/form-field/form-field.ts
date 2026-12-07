import { Component, ElementRef, Signal, computed, effect, inject, input } from '@angular/core';

export interface FieldErrorLike {
  readonly kind: string;
  readonly message?: string;
}

/** Minimal shape of a Signal Forms field (`form.brand`) that this component reads. */
export type FieldLike = () => {
  readonly touched: Signal<boolean>;
  readonly errors: Signal<readonly FieldErrorLike[]>;
  readonly required: Signal<boolean>;
};

const DEFAULT_MESSAGES: Record<string, string> = {
  required: 'Este campo es obligatorio.',
  min: 'El valor es menor al permitido.',
  max: 'El valor es mayor al permitido.',
  parse: 'El valor no es válido.',
};

@Component({
  selector: 'app-form-field',
  styleUrl: './form-field.scss',
  templateUrl: './form-field.html',
})
export class FormFieldWrapper {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly label = input.required<string>();
  readonly fieldId = input.required<string>();
  readonly field = input.required<FieldLike>();
  readonly hint = input<string | null>(null);
  readonly serverErrors = input<readonly string[]>([]);

  protected readonly required = computed(() => this.field()().required());
  protected readonly messages = computed(() => {
    const state = this.field()();
    const local = state.touched()
      ? state
          .errors()
          .map((error) => error.message ?? DEFAULT_MESSAGES[error.kind] ?? 'Valor no válido.')
      : [];
    return [...local, ...this.serverErrors()];
  });
  protected readonly errorId = computed(() => `${this.fieldId()}-error`);
  protected readonly hintId = computed(() => `${this.fieldId()}-hint`);

  constructor() {
    effect(() => {
      const control = this.host.nativeElement.querySelector(`[id="${this.fieldId()}"]`);
      if (!control) {
        return;
      }
      const described: string[] = [];
      if (this.hint()) {
        described.push(this.hintId());
      }
      if (this.messages().length > 0) {
        described.push(this.errorId());
      }
      if (described.length > 0) {
        control.setAttribute('aria-describedby', described.join(' '));
      } else {
        control.removeAttribute('aria-describedby');
      }
      control.setAttribute('aria-invalid', this.messages().length > 0 ? 'true' : 'false');
    });
  }
}
