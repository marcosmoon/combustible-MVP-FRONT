import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { DriversService } from './drivers.service';

describe('DriversService', () => {
  let http: HttpTestingController;
  let service: DriversService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(DriversService);
  });

  afterEach(() => http.verify());

  it('requests GET /api/drivers', () => {
    service.list().subscribe();
    const req = http.expectOne('/api/drivers');
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('requests GET /api/drivers/available', () => {
    service.listAvailable().subscribe();
    const req = http.expectOne('/api/drivers/available');
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('requests GET /api/drivers/{id}', () => {
    service.get('d1').subscribe();
    const req = http.expectOne('/api/drivers/d1');
    expect(req.request.method).toBe('GET');
    req.flush({});
  });

  it('posts the corporate user to mark as driver', () => {
    service.create({ corporateUserId: 'u1' }).subscribe();
    const req = http.expectOne('/api/drivers');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ corporateUserId: 'u1' });
    req.flush({});
  });

  it('puts the usual vehicle, allowing null to clear it', () => {
    service.setVehicle('d1', { vehicleId: null }).subscribe();
    const req = http.expectOne('/api/drivers/d1/vehicle');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ vehicleId: null });
    req.flush({});
  });
});
