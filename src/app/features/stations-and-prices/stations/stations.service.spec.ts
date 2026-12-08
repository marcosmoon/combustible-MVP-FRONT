import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { StationsService } from './stations.service';

describe('StationsService', () => {
  let service: StationsService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(StationsService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lists stations with search and paging', () => {
    service.list({ search: 'hipodromo', page: 2, pageSize: 20 }).subscribe();

    const request = http.expectOne((r) => r.url === '/api/fuel-stations');
    expect(request.request.params.toString()).toBe('page=2&pageSize=20&search=hipodromo');
    request.flush({ items: [], page: 2, pageSize: 20, total: 0 });
  });

  it('lists only the stations without zone', () => {
    service.list({ withoutZone: true, page: 1, pageSize: 20 }).subscribe();

    const request = http.expectOne((r) => r.url === '/api/fuel-stations');
    expect(request.request.params.get('withoutZone')).toBe('true');
    request.flush({ items: [], page: 1, pageSize: 20, total: 0 });
  });

  it('creates a manual station', () => {
    service
      .create({
        name: 'ESTACION MANUAL',
        stateId: 'st1',
        creId: null,
        latitude: null,
        longitude: null,
      })
      .subscribe();

    const request = http.expectOne((r) => r.url === '/api/fuel-stations' && r.method === 'POST');
    expect(request.request.body).toEqual({
      name: 'ESTACION MANUAL',
      stateId: 'st1',
      creId: null,
      latitude: null,
      longitude: null,
    });
    request.flush({});
  });

  it('requests the history of one fuel', () => {
    service.priceHistory('s1', { fuelTypeId: 'f1', page: 1, pageSize: 20 }).subscribe();

    const request = http.expectOne((r) => r.url === '/api/fuel-stations/s1/prices');
    expect(request.request.params.get('fuelTypeId')).toBe('f1');
    request.flush({ items: [], page: 1, pageSize: 20, total: 0 });
  });

  it('requests the prices in force on a date', () => {
    service.pricesAt('s1', '2026-12-07').subscribe();

    const request = http.expectOne((r) => r.url === '/api/fuel-stations/s1/prices/at');
    expect(request.request.params.get('date')).toBe('2026-12-07');
    request.flush([]);
  });
});
