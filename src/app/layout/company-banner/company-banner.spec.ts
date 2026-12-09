import { TestBed } from '@angular/core/testing';
import { provideFakeSession } from '../../core/auth/session.testing';
import { SelectedCompanyService } from '../../core/selected-company/selected-company.service';
import { CompanyBanner } from './company-banner';

describe('CompanyBanner', () => {
  async function setup(superadmin = true) {
    TestBed.configureTestingModule({
      imports: [CompanyBanner],
      providers: [provideFakeSession({ superadmin })],
    });
    const fixture = TestBed.createComponent(CompanyBanner);
    const company = TestBed.inject(SelectedCompanyService);
    await fixture.whenStable();
    return { fixture, company, el: fixture.nativeElement as HTMLElement };
  }

  it('is hidden without a selected company', async () => {
    const { el } = await setup();
    expect(el.querySelector('[role=status]')).toBeNull();
  });

  it('shows the company a superadmin operates as', async () => {
    const { fixture, company, el } = await setup();
    company.select('c1', 'PEPSI');
    fixture.detectChanges();
    expect(el.querySelector('[role=status]')?.textContent).toContain('Operando como PEPSI');
  });

  it('leaves the mode when pressing Salir', async () => {
    const { fixture, company, el } = await setup();
    company.select('c1', 'PEPSI');
    fixture.detectChanges();
    el.querySelector('button')?.click();
    fixture.detectChanges();
    expect(company.companyId()).toBeNull();
    expect(el.querySelector('[role=status]')).toBeNull();
  });

  it('is hidden for a dispatcher', async () => {
    const { fixture, company, el } = await setup(false);
    company.select('c1', 'PEPSI');
    fixture.detectChanges();
    expect(el.querySelector('[role=status]')).toBeNull();
  });
});
