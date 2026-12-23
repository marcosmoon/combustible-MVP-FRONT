import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CaptureFuelLoadRequest } from './fuel-load.model';
import { FuelLoadsService } from './fuel-loads.service';

describe('FuelLoadsService', () => {
  let http: HttpTestingController;
  let service: FuelLoadsService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(FuelLoadsService);
  });

  afterEach(() => http.verify());

  it('gets the detail of a load', () => {
    service.get('l1').subscribe();
    const request = http.expectOne('/api/fuel-loads/l1');

    expect(request.request.method).toBe('GET');
    request.flush({});
  });

  it('posts the capture body', () => {
    const body: CaptureFuelLoadRequest = {
      vehicleId: 'v1',
      fuelStationId: 's1',
      loadDate: '2026-12-09',
      loadTime: '14:30',
      liters: 34,
      pricePerLiter: 25.54,
      odometer: 45230,
      ticketUuid: '3F2504E0-4F89-41D3-9A0C-0305E82C3301',
      faceMatch: false,
    };

    service.create(body).subscribe();
    const request = http.expectOne('/api/fuel-loads');

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(body);
    request.flush({});
  });

  it('posts the same body to the preview endpoint', () => {
    const body: CaptureFuelLoadRequest = {
      cardNumber: 'T-123',
      fuelStationId: 's1',
      loadDate: '2026-12-09',
      loadTime: '08:05',
      amount: 868.36,
      pricePerLiter: 25.54,
      odometer: 1000,
    };

    service.preview(body).subscribe();
    const request = http.expectOne('/api/fuel-loads/preview');

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(body);
    request.flush({});
  });

  it('lists with paging and no vehicle filter by default', () => {
    service.list({ page: 2, pageSize: 20 }).subscribe();
    const request = http.expectOne((r) => r.url === '/api/fuel-loads');

    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('page')).toBe('2');
    expect(request.request.params.get('pageSize')).toBe('20');
    expect(request.request.params.has('vehicleId')).toBe(false);
    request.flush({ items: [], page: 2, pageSize: 20, total: 0 });
  });

  it('sends the vehicle filter when present', () => {
    service.list({ vehicleId: 'v1', page: 1, pageSize: 20 }).subscribe();
    const request = http.expectOne((r) => r.url === '/api/fuel-loads');

    expect(request.request.params.get('vehicleId')).toBe('v1');
    request.flush({ items: [], page: 1, pageSize: 20, total: 0 });
  });

  it('sends the authorization filter only when present', () => {
    service.list({ authorization: 'Unauthorized', page: 1, pageSize: 20 }).subscribe();
    const on = http.expectOne((r) => r.url === '/api/fuel-loads');
    expect(on.request.params.get('authorization')).toBe('Unauthorized');
    on.flush({ items: [], page: 1, pageSize: 20, total: 0 });

    service.list({ page: 1, pageSize: 20 }).subscribe();
    const off = http.expectOne((r) => r.url === '/api/fuel-loads');
    expect(off.request.params.has('authorization')).toBe(false);
    off.flush({ items: [], page: 1, pageSize: 20, total: 0 });
  });

  it('sends onlyAlerts=true only when requested', () => {
    service.list({ onlyAlerts: true, page: 1, pageSize: 20 }).subscribe();
    const on = http.expectOne((r) => r.url === '/api/fuel-loads');
    expect(on.request.params.get('onlyAlerts')).toBe('true');
    on.flush({ items: [], page: 1, pageSize: 20, total: 0 });

    service.list({ onlyAlerts: false, page: 1, pageSize: 20 }).subscribe();
    const off = http.expectOne((r) => r.url === '/api/fuel-loads');
    expect(off.request.params.has('onlyAlerts')).toBe(false);
    off.flush({ items: [], page: 1, pageSize: 20, total: 0 });
  });

  it('puts the ticket of a load', () => {
    service.attachTicket('l1', { ticketUuid: 'u', ticketAmount: 10.5 }).subscribe();

    const request = http.expectOne('/api/fuel-loads/l1/ticket');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ ticketUuid: 'u', ticketAmount: 10.5 });
    request.flush({});
  });

  it('exports with the filters and without paging, as a file', () => {
    service.export({ vehicleId: 'v1', onlyAlerts: true, page: 2, pageSize: 20 }).subscribe();
    const request = http.expectOne('/api/fuel-loads/export?vehicleId=v1&onlyAlerts=true');

    expect(request.request.responseType).toBe('blob');
    request.flush(new Blob(['a']));
  });

  it('posts the rows of the import to the batch endpoint', () => {
    const rows = [
      {
        plate: 'ABC-123',
        station: 'PL/12345/EXP/ES/2015',
        loadDate: '2026-12-09',
        loadTime: '14:30',
        liters: 34.5,
        pricePerLiter: 25.54,
        odometer: 45230,
      },
    ];
    let result: unknown;

    service.importLoads(rows).subscribe((r) => (result = r));
    const request = http.expectOne('/api/fuel-loads/batch');

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ rows });
    request.flush({ imported: 1, duplicates: 0, errors: [] });
    expect(result).toEqual({ imported: 1, duplicates: 0, errors: [] });
  });

  it('releases a load with its reason', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);

    TestBed.inject(FuelLoadsService).release('l1', 'Urgencia').subscribe();
    const request = http.expectOne('/api/fuel-loads/l1/release');

    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ reason: 'Urgencia' });
    request.flush({});
    http.verify();
  });
});
