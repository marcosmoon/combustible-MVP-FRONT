import { Component, computed, inject } from '@angular/core';
import { SelectedCompanyService } from '../../../core/selected-company/selected-company.service';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { PeriodSection } from '../period-section/period-section';

@Component({
  imports: [PageHeader, PeriodSection],
  selector: 'app-report-periods-page',
  templateUrl: './report-periods-page.html',
})
export class ReportPeriodsPage {
  private readonly selectedCompany = inject(SelectedCompanyService);
  protected readonly title = computed(() => {
    const name = this.selectedCompany.companyName();
    return name ? `Periodos de los reportes de ${name}` : 'Periodos de los reportes';
  });
}
