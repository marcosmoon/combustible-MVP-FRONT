import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { FuelStation } from '../station.model';
import { StationsService } from '../stations.service';
import { StationList } from './station-list';

const station: FuelStation = {
  id: 's1',
  placeId: '2039',
  creId: 'PL/658/EXP/ES/2015',
  name: 'ESTACION HIPODROMO',
  latitude: 32.47641,
  longitude: -116.9214,
  origin: 'Cne',
};

describe('StationList', () => {
  async function setup(service: Partial<StationsService>) {
    TestBed.configureTestingModule({
      imports: [StationList],
      providers: [provideRouter([]), { provide: StationsService, useValue: service }],
    });
    const fixture = TestBed.createComponent(StationList);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows the stations and opens the prices of the chosen one', async () => {
    const element = await setup({
      list: () => of({ items: [station], page: 1, pageSize: 20, total: 1 }),
    });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    expect(element.textContent).toContain('ESTACION HIPODROMO');
    element.querySelector<HTMLButtonElement>('tbody button')?.click();

    expect(navigate).toHaveBeenCalledWith(['/stations-and-prices/stations', 's1']);
  });

  it('shows a dash for a station without coordinates', async () => {
    const element = await setup({
      list: () =>
        of({
          items: [{ ...station, latitude: null, longitude: null }],
          page: 1,
          pageSize: 20,
          total: 1,
        }),
    });

    expect(element.querySelector('tbody')?.textContent).toContain('—');
    expect(element.querySelector('tbody')?.textContent).not.toContain('null');
  });

  it('shows the error notice when the API fails', async () => {
    const element = await setup({ list: () => throwError(() => new Error('boom')) });

    expect(element.querySelector('app-api-error-notice')).not.toBeNull();
  });
});
