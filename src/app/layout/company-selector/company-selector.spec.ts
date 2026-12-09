import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { SelectedCompanyService } from '../../core/selected-company/selected-company.service';
import { Client } from '../../features/clients/client.model';
import { CompanySelector } from './company-selector';

const CLIENTS: Client[] = [
  {
    id: 'c1',
    externalId: 'empresa-a',
    name: 'Empresa A',
    activatedAt: '2026-12-09T00:00:00Z',
  },
  {
    id: 'c2',
    externalId: 'empresa-b',
    name: 'Empresa B',
    activatedAt: '2026-12-09T00:00:00Z',
  },
];

describe('CompanySelector', () => {
  let http: HttpTestingController;
  let selectedCompany: SelectedCompanyService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CompanySelector],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    selectedCompany = TestBed.inject(SelectedCompanyService);
  });

  afterEach(() => http.verify());

  async function load(clients: Client[] = CLIENTS) {
    const fixture = TestBed.createComponent(CompanySelector);
    const el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    http.expectOne('/api/clients').flush(clients);
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, el, select: () => el.querySelector('select') as HTMLSelectElement };
  }

  it('lists the activated companies', async () => {
    const { el, select } = await load();

    expect(el.querySelector('label')?.textContent).toContain('Empresa');
    expect(select().options.length).toBe(3);
    expect(select().options[1].textContent).toContain('Empresa A');
    expect(select().options[2].textContent).toContain('Empresa B');
  });

  it('keeps the selected company in the shared service', async () => {
    const { fixture, select } = await load();

    select().value = 'c2';
    select().dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(selectedCompany.companyId()).toBe('c2');
    expect(selectedCompany.companyName()).toBe('Empresa B');
  });

  it('shows an error when the companies cannot be loaded', async () => {
    const fixture = TestBed.createComponent(CompanySelector);
    const el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    http.expectOne('/api/clients').flush(null, { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(el.querySelector('[role=alert]')?.textContent).toContain(
      'No se pudieron cargar las empresas.',
    );
  });
});
