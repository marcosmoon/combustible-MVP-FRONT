import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { SelectedCompanyService } from '../../core/selected-company/selected-company.service';
import { CompanyRequired } from './company-required';

describe('CompanyRequired', () => {
  afterEach(() => document.body.replaceChildren());

  function setup() {
    TestBed.configureTestingModule({
      imports: [CompanyRequired],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap({ returnUrl: '/alerts' }) } },
        },
      ],
    });
    TestBed.inject(SelectedCompanyService).select(null, null);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(CompanyRequired);
    return { fixture, navigate, el: fixture.nativeElement as HTMLElement };
  }

  it('moves the focus to the company selector', async () => {
    const selector = document.body.appendChild(document.createElement('select'));
    selector.id = 'company-selector';
    const { fixture, el } = setup();
    await fixture.whenStable();

    el.querySelector('button')!.click();

    expect(document.activeElement).toBe(selector);
  });

  it('goes on to the requested screen once a company is chosen', async () => {
    const { fixture, navigate } = setup();
    await fixture.whenStable();
    expect(navigate).not.toHaveBeenCalled();

    TestBed.inject(SelectedCompanyService).select('c1', 'PEPSI');
    await fixture.whenStable();

    expect(navigate).toHaveBeenCalledWith('/alerts');
  });
});
