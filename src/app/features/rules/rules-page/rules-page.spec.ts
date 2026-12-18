import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { SelectedCompanyService } from '../../../core/selected-company/selected-company.service';
import { ClientSettings } from '../../../shared/models/client-settings.model';
import { ReportPeriodsService } from '../../report-periods/report-periods.service';
import { periodsOf } from '../../report-periods/report-periods.testing';
import { RulesService } from '../rules.service';
import { RulesPage } from './rules-page';

const SETTINGS: ClientSettings = {
  clientId: 'c1',
  clientName: 'Empresa A',
  performanceTolerancePercent: 8,
  priceTolerancePercent: 5,
  defaultKmPerDay: 120,
  splittingWindowHours: 2.5,
  restrictedHoursStart: 22,
  restrictedHoursEnd: 6,
  capMarginPercent: 7.5,
  defaultDistanceKm: 300,
  ticketDeadlineDays: 5,
  ticketAmountTolerancePercent: 1.5,
  identityMode: 'Blocking',
  amountCapMode: 'Blocking',
  gpsMode: 'Informative',
  odometerPhotoMode: 'Informative',
  allowTollRoads: true,
  fixedPricePerLiter: null,
  deviationMarginPercent: 10,
  updatedAt: null,
  updatedBy: null,
};

describe('RulesPage', () => {
  afterEach(() => vi.restoreAllMocks());

  function setup(
    getMySettings: () => ReturnType<RulesService['getMySettings']> = () => of(SETTINGS),
    companyId: string | null = 'c1',
  ) {
    const service = { getMySettings: vi.fn(getMySettings) };
    TestBed.configureTestingModule({
      imports: [RulesPage],
      providers: [
        { provide: RulesService, useValue: service },
        {
          provide: ReportPeriodsService,
          useValue: { list: vi.fn(() => of(periodsOf('Dashboard', 30, [7, 30]))) },
        },
      ],
    });
    const selectedCompany = TestBed.inject(SelectedCompanyService);
    selectedCompany.select(companyId);
    const fixture = TestBed.createComponent(RulesPage);
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, el, service, selectedCompany };
  }

  async function load(fixture: ComponentFixture<RulesPage>): Promise<void> {
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
  }

  it('lists the report periods without editing actions', async () => {
    const { fixture, el } = setup();
    await load(fixture);

    expect(el.textContent).toContain('Periodos del panel');
    expect(el.textContent).toContain('Periodos de rendimiento');
    expect(el.textContent).toContain('7 días');
    expect(el.textContent).toContain('Predeterminado');
    expect(el.textContent).not.toContain('Agregar periodo');
    expect(el.textContent).not.toContain('Eliminar');
  });

  it('shows the six parameters of the company in read-only mode', async () => {
    const { fixture, el } = setup();
    await load(fixture);

    expect(el.textContent).toContain('Empresa A');
    expect(el.textContent).toContain('Tolerancia de rendimiento');
    expect(el.textContent).toContain('8 %');
    expect(el.textContent).toContain('Tolerancia de precio');
    expect(el.textContent).toContain('5 %');
    expect(el.textContent).toContain('Km por día por defecto');
    expect(el.textContent).toContain('120 km');
    expect(el.textContent).toContain('Ventana de fraccionamiento (h)');
    expect(el.textContent).toContain('2.5 h');
    expect(el.textContent).toContain('Inicio del horario restringido (h)');
    expect(el.textContent).toContain('22 h');
    expect(el.textContent).toContain('Fin del horario restringido (h)');
    expect(el.textContent).toContain('6 h');
    expect(el.textContent).toContain('Plazo de comprobación (días)');
    expect(el.textContent).toContain('5 días');
    expect(el.textContent).toContain('Tolerancia del monto del ticket (%)');
    expect(el.textContent).toContain('1.5 %');
    expect(el.textContent).toContain('Controles de autorización');
    expect(el.textContent).toContain('Margen del monto tope (%)');
    expect(el.textContent).toContain('7.5 %');
    expect(el.textContent).toContain('Distancia por defecto (km)');
    expect(el.textContent).toContain('300 km');
    const rows = Array.from(el.querySelectorAll('.rules__row')).map((r) =>
      r.textContent?.replace(/\s+/g, '').trim(),
    );
    expect(rows).toContain('Modo·IdentidadBloqueante');
    expect(rows).toContain('Modo·MontotopeBloqueante');
    expect(rows).toContain('Modo·PresenciaGPSInformativo');
    expect(rows).toContain('Modo·FotodelodómetroInformativo');
    expect(el.querySelector('input, select, textarea, button')).toBeNull();
  });

  it('shows the API detail when the company cannot be resolved', async () => {
    const { fixture, el } = setup(
      () =>
        throwError(
          () =>
            new HttpErrorResponse({
              status: 403,
              error: { detail: 'Selecciona una empresa para consultar sus parámetros.' },
            }),
        ),
      null,
    );
    await load(fixture);

    expect(el.querySelector('app-api-error-notice')?.textContent).toContain(
      'Selecciona una empresa para consultar sus parámetros.',
    );
    expect(el.querySelector('.rules__list')).toBeNull();
  });

  it('reloads the parameters when the selected company changes', async () => {
    const { fixture, service, selectedCompany } = setup();
    await load(fixture);
    expect(service.getMySettings).toHaveBeenCalledTimes(1);

    selectedCompany.select('c2');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(service.getMySettings).toHaveBeenCalledTimes(2);
  });
});
