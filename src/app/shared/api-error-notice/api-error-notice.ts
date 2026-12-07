import { Component, input } from '@angular/core';

@Component({
  selector: 'app-api-error-notice',
  template: `
    @if (visible()) {
      <p role="alert">{{ message() }}</p>
    }
  `,
})
export class ApiErrorNotice {
  readonly visible = input(true);
  readonly message = input('No se pudo cargar la información. Intenta de nuevo.');
}
