import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { State } from './state.model';
import { StatesService } from './states.service';

describe('StatesService', () => {
  let http: HttpTestingController;
  let service: StatesService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(StatesService);
  });

  afterEach(() => http.verify());

  it('requests GET /api/states', () => {
    const states: State[] = [{ id: 'a', cveEnt: '01', name: 'Aguascalientes' }];
    let result: State[] = [];

    service.list().subscribe((value) => (result = value));

    const req = http.expectOne('/api/states');
    expect(req.request.method).toBe('GET');
    req.flush(states);
    expect(result).toEqual(states);
  });
});
