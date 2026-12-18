import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { SaveLocationRequest } from '../location.model';
import { LocationsService } from '../locations.service';
import { LocationDialog } from './location-dialog';

@Component({
  imports: [LocationDialog],
  template: `
    <button type="button" id="opener">Abrir</button>
    <app-location-dialog
      [open]="open()"
      [busy]="busy()"
      [errorMessage]="error()"
      [serverErrors]="fieldErrors()"
      (submitted)="submitted.push($event)"
      (cancelled)="cancelled = cancelled + 1"
    />
  `,
})
class Host {
  readonly open = signal(false);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly fieldErrors = signal<Record<string, string[]>>({});
  readonly submitted: SaveLocationRequest[] = [];
  cancelled = 0;
}

describe('LocationDialog', () => {
  beforeAll(() => {
    // jsdom does not implement the modal methods of <dialog>.
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
  });

  async function setup() {
    const candidate = {
      placeId: 'p1',
      name: 'Centro',
      address: 'Puebla, Pue.',
      latitude: 19.04,
      longitude: -98.2,
    };
    TestBed.configureTestingModule({
      providers: [
        {
          provide: LocationsService,
          useValue: { search: () => of([candidate]), states: () => of([]) },
        },
      ],
    });
    const fixture = TestBed.createComponent(Host);
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();
    return { fixture, host: fixture.componentInstance, el: fixture.nativeElement as HTMLElement };
  }

  async function fill(
    fixture: { whenStable(): Promise<void> },
    el: HTMLElement,
    id: string,
    value: string,
  ) {
    const input = el.querySelector(`#${id}`) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  function submit(el: HTMLElement): void {
    el.querySelector('dialog form')?.dispatchEvent(new Event('submit', { cancelable: true }));
  }

  afterEach(() => document.body.replaceChildren());

  it('opens the modal and focuses the name', async () => {
    const { fixture, host, el } = await setup();
    expect(el.querySelector('dialog')?.open).toBe(false);

    host.open.set(true);
    await fixture.whenStable();

    expect(el.querySelector('dialog')?.open).toBe(true);
    expect(document.activeElement?.id).toBe('nl-name');
    expect(el.querySelector('dialog')?.getAttribute('aria-labelledby')).toBe(
      'location-dialog-title',
    );
  });

  it('emits the request with nulls for the empty optional fields', async () => {
    const { fixture, host, el } = await setup();
    host.open.set(true);
    await fixture.whenStable();
    await fill(fixture, el, 'nl-name', ' Planta Sur ');
    await fill(fixture, el, 'nl-municipality', 'Apodaca');
    submit(el);
    await fixture.whenStable();

    expect(host.submitted).toEqual([
      { name: 'Planta Sur', state: null, municipality: 'Apodaca', address: null },
    ]);
  });

  it('gives the new location the coordinates of the chosen address', async () => {
    const { fixture, host, el } = await setup();
    host.open.set(true);
    await fixture.whenStable();
    const box = el.querySelector('#nl-search') as HTMLInputElement;
    box.value = 'Puebla centro';
    [...el.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Buscar')?.click();
    await fixture.whenStable();
    [...el.querySelectorAll('button')].find((b) => b.textContent?.includes('Centro'))?.click();
    await fixture.whenStable();
    submit(el);
    await fixture.whenStable();

    expect(host.submitted).toEqual([
      {
        name: 'Centro',
        state: null,
        municipality: null,
        address: 'Puebla, Pue.',
        latitude: 19.04,
        longitude: -98.2,
        placeId: 'p1',
      },
    ]);
  });

  it('requires the name', async () => {
    const { fixture, host, el } = await setup();
    host.open.set(true);
    await fixture.whenStable();
    submit(el);
    await fixture.whenStable();

    expect(host.submitted).toEqual([]);
    expect(el.querySelector('#nl-name')?.getAttribute('aria-invalid')).toBe('true');
  });

  it('shows the server errors and the notice', async () => {
    const { fixture, host, el } = await setup();
    host.open.set(true);
    host.fieldErrors.set({ name: ['Ya existe una ubicación con ese nombre.'] });
    host.error.set('No se pudo guardar la ubicación. Intenta de nuevo.');
    await fixture.whenStable();

    expect(el.textContent).toContain('Ya existe una ubicación con ese nombre.');
    expect(el.querySelector('app-api-error-notice')).not.toBeNull();
  });

  it('emits cancelled from the button and the Escape event, and returns the focus', async () => {
    const { fixture, host, el } = await setup();
    (el.querySelector('#opener') as HTMLElement).focus();
    host.open.set(true);
    await fixture.whenStable();

    const cancel = new Event('cancel', { cancelable: true });
    el.querySelector('dialog')?.dispatchEvent(cancel);
    expect(cancel.defaultPrevented).toBe(true);
    (el.querySelector('.location-dialog__actions button') as HTMLElement).click();
    expect(host.cancelled).toBe(2);

    host.open.set(false);
    await fixture.whenStable();
    expect(el.querySelector('dialog')?.open).toBe(false);
    expect(document.activeElement?.id).toBe('opener');
  });
});
