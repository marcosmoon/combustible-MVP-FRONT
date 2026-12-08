import { registerLocaleData } from '@angular/common';
import localeEsMx from '@angular/common/locales/es-MX';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { NEVER, of } from 'rxjs';
import { StationsService } from '../stations.service';
import { StationDetail } from './station-detail';

registerLocaleData(localeEsMx);

describe('StationDetail', () => {
  it('shows the history and the price in force on the chosen date', async () => {
    const pricesAt = vi.fn((_id: string, date: string) =>
      of([
        {
          fuelTypeId: 'f1',
          fuelTypeName: 'Magna',
          price: date === '2026-01-10' ? 20 : 22.95,
          effectiveAt: '2026-01-10T12:00:00Z',
        },
      ]),
    );
    const service: Partial<StationsService> = {
      get: () =>
        of({
          id: 's1',
          placeId: '2039',
          creId: null,
          name: 'ESTACION UNO',
          latitude: 20,
          longitude: -99,
          stateId: 'st-hgo',
          stateName: 'Hidalgo',
          municipalityId: 'm-pach',
          municipalityName: 'Pachuca de Soto',
          zoneName: 'Hidalgo',
          origin: 'Cne',
        }),
      priceHistory: () =>
        of({
          items: [
            {
              id: 'p1',
              fuelTypeId: 'f1',
              fuelTypeName: 'Magna',
              price: 22.95,
              effectiveAt: '2026-12-07T21:00:00Z',
            },
          ],
          page: 1,
          pageSize: 20,
          total: 1,
        }),
      pricesAt,
      fuelTypes: () => of([{ id: 'f1', name: 'Magna' }]),
    };
    TestBed.configureTestingModule({
      imports: [StationDetail],
      providers: [
        provideRouter([]),
        { provide: LOCALE_ID, useValue: 'es-MX' },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: 's1' }) } },
        },
        { provide: StationsService, useValue: service },
      ],
    });
    const fixture = TestBed.createComponent(StationDetail);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('ESTACION UNO');
    expect(element.textContent).toContain('Hidalgo');
    expect(element.textContent).toContain('Pachuca de Soto');
    expect(element.querySelector('tbody')?.textContent).toContain('$22.95');

    const input = element.querySelector('input[type=date]') as HTMLInputElement;
    input.value = '2026-01-10';
    input.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(pricesAt).toHaveBeenLastCalledWith('s1', '2026-01-10');
    expect(element.querySelector('ul')?.textContent).toContain('$20.00');
  });

  it('keeps the total while the next history page loads', async () => {
    const service: Partial<StationsService> = {
      get: () => NEVER,
      fuelTypes: () => of([]),
      priceHistory: (_id, query) =>
        query.page === 1 ? of({ items: [], page: 1, pageSize: 20, total: 45 }) : NEVER,
    };
    TestBed.configureTestingModule({
      imports: [StationDetail],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: 's1' }) } },
        },
        { provide: StationsService, useValue: service },
      ],
    });
    const fixture = TestBed.createComponent(StationDetail);
    const element = fixture.nativeElement as HTMLElement;
    const pager = () => element.querySelector('.pagination')?.textContent;
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(pager()).toContain('45 registros');
    });

    element.querySelector<HTMLButtonElement>('.pagination button:last-child')?.click();
    fixture.detectChanges();

    expect(pager()).toContain('Página 2 de 3');
    expect(pager()).toContain('45 registros');
  });
});
