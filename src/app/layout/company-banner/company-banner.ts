import { Component, computed, inject } from '@angular/core';
import { SessionService } from '../../core/auth/session.service';
import { SelectedCompanyService } from '../../core/selected-company/selected-company.service';

@Component({
  selector: 'app-company-banner',
  styleUrl: './company-banner.scss',
  templateUrl: './company-banner.html',
})
export class CompanyBanner {
  private readonly session = inject(SessionService);
  private readonly selectedCompany = inject(SelectedCompanyService);

  protected readonly visible = computed(
    () => this.session.isSuperadmin() && this.selectedCompany.companyId() !== null,
  );
  protected readonly name = computed(() => this.selectedCompany.companyName() ?? 'la empresa');

  protected exit(): void {
    this.selectedCompany.clear();
  }
}
