import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { SelectedCompanyService } from '../../core/selected-company/selected-company.service';
import { ClientsService } from '../../features/clients/clients.service';

@Component({
  selector: 'app-company-selector',
  styleUrl: './company-selector.scss',
  templateUrl: './company-selector.html',
})
export class CompanySelector {
  private readonly clients = inject(ClientsService);
  private readonly selectedCompany = inject(SelectedCompanyService);

  protected readonly companies = rxResource({ stream: () => this.clients.list() });
  protected readonly selectedId = this.selectedCompany.companyId;
  protected readonly failed = computed(() => this.companies.error() !== undefined);

  protected onChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    const company = this.companies.hasValue()
      ? this.companies.value().find((item) => item.id === value)
      : undefined;
    this.selectedCompany.select(value === '' ? null : value, company?.name ?? null);
  }
}
