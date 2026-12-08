import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ReferencePricesService } from './reference-prices.service';

describe('ReferencePricesService', () => {
  let service: ReferencePricesService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ReferencePricesService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lists reference prices with the zone and fuel filters', () => {
    service.list({ stateId: 'st1', fuelTypeId: 'f1', page: 2, pageSize: 20 }).subscribe();

    const request = http.expectOne((r) => r.url === '/api/reference-prices');
    expect(request.request.params.toString()).toBe('page=2&pageSize=20&stateId=st1&fuelTypeId=f1');
    request.flush({ items: [], page: 2, pageSize: 20, total: 0 });
  });

  it('omits the filters when none is chosen', () => {
    service.list({ page: 1, pageSize: 20 }).subscribe();

    const request = http.expectOne((r) => r.url === '/api/reference-prices');
    expect(request.request.params.toString()).toBe('page=1&pageSize=20');
    request.flush({ items: [], page: 1, pageSize: 20, total: 0 });
  });
});
