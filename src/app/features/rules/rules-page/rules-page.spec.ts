import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { ClientSettings } from '../../../shared/models/client-settings.model';
import { RulesService } from '../rules.service';
import { RulesPage } from './rules-page';

const SETTINGS: ClientSettings = {
  clientId: 'c1',
  clientName: 'Empresa A',
  performanceTolerancePercent: 8,
  priceTolerancePercent: 5,
  defaultKmPerDay: 120,
  updatedAt: null,
  updatedBy: null,
};

describe('RulesPage', () => {
  afterEach(() => vi.restoreAllMocks());

  function setup(
    getMySettings: () => ReturnType<RulesService['getMySettings']> = () => of(SETTINGS),
  ) {
    const service = { getMySettings: vi.fn(getMySettings) };
    TestBed.configureTestingModule({
      imports: [RulesPage],
      providers: [{ provide: RulesService, useValue: service }],
    });
    const fixture = TestBed.createComponent(RulesPage);
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, el, service };
  }

  async function load(fixture: ComponentFixture<RulesPage>): Promise<void> {
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
  }

  it('shows the three parameters of the company in read-only mode', async () => {
    const { fixture, el } = setup();
    await load(fixture);

    expect(el.textContent).toContain('Empresa A');
    expect(el.textContent).toContain('Tolerancia de rendimiento');
    expect(el.textContent).toContain('8 %');
    expect(el.textContent).toContain('Tolerancia de precio');
    expect(el.textContent).toContain('5 %');
    expect(el.textContent).toContain('Km por día por defecto');
    expect(el.textContent).toContain('120 km');
    expect(el.querySelector('input, select, textarea, button')).toBeNull();
  });

  it('shows the API detail when the company cannot be resolved', async () => {
    const { fixture, el } = setup(() =>
      throwError(
        () =>
          new HttpErrorResponse({
            status: 403,
            error: { detail: 'Selecciona una empresa para consultar sus parámetros.' },
          }),
      ),
    );
    await load(fixture);

    expect(el.querySelector('app-api-error-notice')?.textContent).toContain(
      'Selecciona una empresa para consultar sus parámetros.',
    );
    expect(el.querySelector('.rules__list')).toBeNull();
  });
});
