import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class SelectedCompanyService {
  private readonly selectedId = signal<string | null>(null);

  readonly companyId = this.selectedId.asReadonly();

  select(companyId: string | null): void {
    this.selectedId.set(companyId);
  }
}
