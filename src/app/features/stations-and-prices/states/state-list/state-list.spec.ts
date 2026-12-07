import { TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';
import { State } from '../state.model';
import { StatesService } from '../states.service';
import { StateList } from './state-list';

async function render(result: Observable<State[]>): Promise<HTMLElement> {
  TestBed.configureTestingModule({
    imports: [StateList],
    providers: [{ provide: StatesService, useValue: { list: () => result } }],
  });
  const fixture = TestBed.createComponent(StateList);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('StateList', () => {
  it('renders a row per state', async () => {
    const el = await render(
      of([
        { id: 'a', cveEnt: '01', name: 'Aguascalientes' },
        { id: 'b', cveEnt: '02', name: 'Baja California' },
      ]),
    );

    const rows = el.querySelectorAll('tbody tr');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('01');
    expect(rows[1].textContent).toContain('Baja California');
  });

  it('shows the error notice when the request fails', async () => {
    const el = await render(throwError(() => new Error('boom')));

    expect(el.querySelector('app-api-error-notice')?.textContent).toContain(
      'No se pudo cargar la información',
    );
    expect(el.querySelector('table')).toBeNull();
  });
});
