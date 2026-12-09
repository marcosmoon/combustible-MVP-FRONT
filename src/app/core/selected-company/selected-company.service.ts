import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class SelectedCompanyService {
  private readonly selectedId = signal<string | null>(null);
  private readonly selectedName = signal<string | null>(null);

  readonly companyId = this.selectedId.asReadonly();
  readonly companyName = this.selectedName.asReadonly();

  select(companyId: string | null, companyName: string | null = null): void {
    this.selectedId.set(companyId);
    this.selectedName.set(companyId === null ? null : companyName);
  }

  /** Leaves the "operate as client" mode. */
  clear(): void {
    this.select(null);
  }
}
