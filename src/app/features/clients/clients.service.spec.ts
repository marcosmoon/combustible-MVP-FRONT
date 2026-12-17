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

  it('loads the parameters of a client', () => {
    service.getSettings('c1').subscribe();

    const request = http.expectOne('/api/clients/c1/settings');
    expect(request.request.method).toBe('GET');
    request.flush({});
  });

  it('updates the parameters of a client', () => {
    const body = {
      performanceTolerancePercent: 8,
      priceTolerancePercent: 5,
      defaultKmPerDay: 120,
      splittingWindowHours: 2.5,
      restrictedHoursStart: 22,
      restrictedHoursEnd: 6,
      capMarginPercent: 10,
      defaultDistanceKm: 300,
      ticketDeadlineDays: 5,
      ticketAmountTolerancePercent: 1,
      identityMode: 'Blocking' as const,
      amountCapMode: 'Blocking' as const,
      gpsMode: 'Informative' as const,
      odometerPhotoMode: 'Informative' as const,
    };

    service.updateSettings('c1', body).subscribe();

    const request = http.expectOne(
      (r) => r.url === '/api/clients/c1/settings' && r.method === 'PUT',
    );
    expect(request.request.body).toEqual(body);
    request.flush({});
  });

  it('lists the users of a client', () => {
    service.listUsers('c1').subscribe();

    const request = http.expectOne('/api/clients/c1/users');
    expect(request.request.method).toBe('GET');
    request.flush([]);
  });

  it('creates a user of a client', () => {
    const body = { email: 'ana@prueba.mx', firstName: 'Ana', lastName: 'López' };

    service.createUser('c1', body).subscribe();

    const request = http.expectOne((r) => r.url === '/api/clients/c1/users' && r.method === 'POST');
    expect(request.request.body).toEqual(body);
    request.flush({});
  });

  it('removes a user of a client', () => {
    service.removeUser('c1', 'u1').subscribe();

    const request = http.expectOne('/api/clients/c1/users/u1');
    expect(request.request.method).toBe('DELETE');
    request.flush(null);
  });
});
