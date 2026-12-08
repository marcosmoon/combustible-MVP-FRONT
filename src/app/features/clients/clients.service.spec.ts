import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ClientsService } from './clients.service';

describe('ClientsService', () => {
  let service: ClientsService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ClientsService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lists the activated clients', () => {
    service.list().subscribe();

    const request = http.expectOne('/api/clients');
    expect(request.request.method).toBe('GET');
    request.flush([]);
  });

  it('lists the corporate companies available to activate', () => {
    service.listAvailable().subscribe();

    const request = http.expectOne('/api/clients/available');
    expect(request.request.method).toBe('GET');
    request.flush([]);
  });

  it('activates a company', () => {
    service.activate({ externalId: 'empresa-a' }).subscribe();

    const request = http.expectOne((r) => r.url === '/api/clients' && r.method === 'POST');
    expect(request.request.body).toEqual({ externalId: 'empresa-a' });
    request.flush({});
  });
});
