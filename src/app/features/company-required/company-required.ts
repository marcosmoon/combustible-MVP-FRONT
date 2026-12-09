import { Component } from '@angular/core';
import { PageHeader } from '../../shared/ui/page-header/page-header';

@Component({
  imports: [PageHeader],
  selector: 'app-company-required',
  template: `
    <app-page-header title="Elige una empresa para operar" />
    <p class="hint" role="status">
      Esta pantalla muestra datos de un cliente. Selecciona una empresa en el encabezado para
      continuar.
    </p>
  `,
})
export class CompanyRequired {}
