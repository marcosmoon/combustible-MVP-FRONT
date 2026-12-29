import { Component, DOCUMENT, effect, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { SelectedCompanyService } from '../../core/selected-company/selected-company.service';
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
    <button type="button" class="btn" (click)="focusSelector()">Elegir empresa</button>
  `,
  styles: `
    .btn {
      margin-top: var(--space-4);
    }
  `,
})
export class CompanyRequired {
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);
  private readonly returnUrl = inject(ActivatedRoute).snapshot.queryParamMap.get('returnUrl');
  private readonly selectedCompany = inject(SelectedCompanyService);

  constructor() {
    // Once a company is chosen, go on to the screen that asked for one.
    effect(() => {
      if (this.selectedCompany.companyId() !== null && this.returnUrl?.startsWith('/')) {
        void this.router.navigateByUrl(this.returnUrl);
      }
    });
  }

  /** The selector lives in the header, outside this screen. */
  protected focusSelector(): void {
    this.document.querySelector<HTMLElement>('#company-selector')?.focus();
  }
}
