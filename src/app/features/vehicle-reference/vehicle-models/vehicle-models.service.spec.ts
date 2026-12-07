import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { VehicleModelRequest } from './vehicle-model.model';
import { VehicleModelsService } from './vehicle-models.service';

describe('VehicleModelsService', () => {
  let http: HttpTestingController;
  let service: VehicleModelsService;
  const manual: VehicleModelRequest = {
    brand: 'X',
    model: 'Y',
    year: 2024,
    fuelTypeId: 'f1',
    combinedKmPerLiter: 12.5,
    tankLiters: 50,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(VehicleModelsService);
  });

  afterEach(() => http.verify());

  it('requests GET /api/fuel-types', () => {
    service.fuelTypes().subscribe();
    const req = http.expectOne('/api/fuel-types');
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('sends only defined list params', () => {
    service.list({ page: 1, pageSize: 20 }).subscribe();
    const bare = http.expectOne((r) => r.url === '/api/vehicle-models');
    expect(bare.request.params.keys().sort()).toEqual(['page', 'pageSize']);
    bare.flush({ items: [], page: 1, pageSize: 20, total: 0 });

    service.list({ search: 'nis', origin: 'Manual', page: 2, pageSize: 20 }).subscribe();
    const full = http.expectOne((r) => r.url === '/api/vehicle-models');
    expect(full.request.params.get('search')).toBe('nis');
    expect(full.request.params.get('origin')).toBe('Manual');
    full.flush({ items: [], page: 2, pageSize: 20, total: 0 });
  });

  it('requests GET /api/vehicle-models/{id}', () => {
    service.get('m1').subscribe();
    const req = http.expectOne('/api/vehicle-models/m1');
    expect(req.request.method).toBe('GET');
    req.flush({});
  });

  it('posts the CONUEE creation body', () => {
    const body = { vehicleReferenceDataId: 'r1', fuelTypeId: null, tankLiters: 60 };
    service.createFromConuee(body).subscribe();
    const req = http.expectOne('/api/vehicle-models/from-conuee');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush({});
  });

  it('posts the manual creation body', () => {
    service.createManual(manual).subscribe();
    const req = http.expectOne('/api/vehicle-models');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(manual);
    req.flush({});
  });

  it('puts the update body', () => {
    service.update('m1', manual).subscribe();
    const req = http.expectOne('/api/vehicle-models/m1');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(manual);
    req.flush({});
  });
});
