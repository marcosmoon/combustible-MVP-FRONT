import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { SelectedCompanyService } from '../../../core/selected-company/selected-company.service';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { ApiValidationProblem } from '../../../shared/api-error-notice/api-validation-problem';
import { AUTHORIZATION_MODE_LABELS } from '../../../shared/models/client-settings.model';
import { PeriodSection } from '../../report-periods/period-section/period-section';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { RulesService } from '../rules.service';

const DEFAULT_ERROR = 'No se pudieron cargar los parámetros de la empresa.';

@Component({
  imports: [ApiErrorNotice, DatePipe, DecimalPipe, PageHeader, PeriodSection],
  selector: 'app-rules-page',
  styleUrl: './rules-page.scss',
  templateUrl: './rules-page.html',
})
export class RulesPage {
  private readonly service = inject(RulesService);
  private readonly selectedCompany = inject(SelectedCompanyService);
  protected readonly modeLabels = AUTHORIZATION_MODE_LABELS;
  protected readonly title = computed(() => {
    const name = this.selectedCompany.companyName();
    return name ? `Reglas de ${name}` : 'Reglas';
  });

  protected readonly settings = rxResource({
    params: () => this.selectedCompany.companyId(),
    stream: () => this.service.getMySettings(),
  });
  protected readonly failed = computed(() => this.settings.error() !== undefined);
  protected readonly errorMessage = computed(() => {
    const error = this.settings.error();
    if (error instanceof HttpErrorResponse) {
      const problem = (error.error ?? {}) as ApiValidationProblem;
      return problem.detail ?? DEFAULT_ERROR;
    }
    return DEFAULT_ERROR;
  });
}
