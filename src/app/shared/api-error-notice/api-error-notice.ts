import { Component, input } from '@angular/core';

@Component({
  selector: 'app-api-error-notice',
  template: `<p class="notice notice--error" role="alert">{{ message() }}</p>`,
})
export class ApiErrorNotice {
  readonly message = input('No se pudo cargar la información. Intenta de nuevo.');
}
