import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Observable, Subject, of, throwError } from 'rxjs';
import { ImportFuelLoadRow, ImportFuelLoadsResponse } from '../fuel-load.model';
import { FuelLoadsService } from '../fuel-loads.service';
import { FUEL_LOADS_CSV_HEADER } from '../fuel-loads-csv';
import { FuelLoadImport } from './fuel-load-import';

const VALID_LINE = '2026-12-09,14:30,ABC-123,,Norte,34.5,,25.54,45230,,,';

describe('FuelLoadImport', () => {
  beforeAll(() => {
    // jsdom does not implement the modal methods of <dialog>.
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
  });

  async function setup(
    importLoads: (rows: ImportFuelLoadRow[]) => Observable<ImportFuelLoadsResponse> = () =>
      of({ imported: 1, duplicates: 0, errors: [] }),
  ) {
    const service = { importLoads: vi.fn(importLoads) };
    TestBed.configureTestingModule({
      imports: [FuelLoadImport],
      providers: [{ provide: FuelLoadsService, useValue: service }],
    });
    const fixture = TestBed.createComponent(FuelLoadImport);
    document.body.appendChild(fixture.nativeElement);
    const el = fixture.nativeElement as HTMLElement;
    const imported = vi.fn();
    const closed = vi.fn();
    fixture.componentInstance.imported.subscribe(imported);
    fixture.componentInstance.closed.subscribe(closed);
    fixture.componentRef.setInput('open', true);
    await fixture.whenStable();

    async function pick(content: string): Promise<void> {
      const input = el.querySelector<HTMLInputElement>('#fuel-load-import-file')!;
      Object.defineProperty(input, 'files', {
        configurable: true,
        value: { item: () => new File([content], 'cargas.csv', { type: 'text/csv' }) },
      });
      input.dispatchEvent(new Event('change'));
      // Reading the file is asynchronous.
      await new Promise((resolve) => setTimeout(resolve, 20));
      await fixture.whenStable();
    }

    return { fixture, el, service, imported, closed, pick };
  }

  afterEach(() => {
    document.body.replaceChildren();
  });

  it('opens the modal with the focus on the file input', async () => {
    const { el } = await setup();

    expect(el.querySelector('dialog')?.open).toBe(true);
    expect(document.activeElement?.id).toBe('fuel-load-import-file');
  });

  it('explains that each row takes plate or card and liters or amount', async () => {
    const { el } = await setup();

    expect(el.textContent).toContain(
      'Cada fila lleva placa o tarjeta, y litros o importe, no ambos',
    );
    expect(el.querySelector('code')?.textContent).toBe(FUEL_LOADS_CSV_HEADER);
  });

  it('sends the rows, shows the summary and tells the list to refresh', async () => {
    const { el, service, imported, pick } = await setup(() =>
      of({ imported: 2, duplicates: 1, errors: [{ row: 3, message: 'La placa no existe.' }] }),
    );

    await pick(`${FUEL_LOADS_CSV_HEADER}\n${VALID_LINE}\n\n${VALID_LINE}\n${VALID_LINE}`);

    expect(service.importLoads).toHaveBeenCalledTimes(1);
    expect(service.importLoads.mock.calls[0][0]).toHaveLength(3);
    const result = el.querySelector('.fuel-load-import__result')!;
    expect(result.querySelector('p')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      '2 importadas, 1 duplicadas (ya existían), 1 con error',
    );
    // Row 3 of the rows sent is the line 5 of the file (a blank line sits between them).
    expect(result.querySelector('li')?.textContent).toBe('Línea 5: La placa no existe.');
    expect(imported).toHaveBeenCalledTimes(1);
  });

  it('does not refresh the list when nothing was imported', async () => {
    const { imported, pick } = await setup(() => of({ imported: 0, duplicates: 1, errors: [] }));

    await pick(`${FUEL_LOADS_CSV_HEADER}\n${VALID_LINE}`);

    expect(imported).not.toHaveBeenCalled();
  });

  it('does not send a file with format errors and lists them by line', async () => {
    const { el, service, pick } = await setup();

    await pick(`${FUEL_LOADS_CSV_HEADER}\n${VALID_LINE}\n2026-99-99,14:30,A,,Norte,1,,2,3,,,`);

    expect(service.importLoads).not.toHaveBeenCalled();
    const alert = el.querySelector('.fuel-load-import__result[role="alert"]')!;
    expect(alert.querySelector('li')?.textContent).toContain('Línea 3: La fecha debe ser');
  });

  it('warns and does not send a file with more than 500 rows', async () => {
    const { el, service, pick } = await setup();

    await pick([FUEL_LOADS_CSV_HEADER, ...Array<string>(501).fill(VALID_LINE)].join('\n'));

    expect(service.importLoads).not.toHaveBeenCalled();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('501');
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('500');
  });

  it('shows a wait message and locks the file and the close button while importing', async () => {
    const pending = new Subject<ImportFuelLoadsResponse>();
    const { el, closed, pick } = await setup(() => pending);

    await pick(`${FUEL_LOADS_CSV_HEADER}\n${VALID_LINE}`);

    expect(el.querySelector('[role="status"]')?.textContent).toContain(
      'Importando… puede tardar hasta un minuto con archivos grandes',
    );
    expect(el.querySelector<HTMLInputElement>('#fuel-load-import-file')?.disabled).toBe(true);
    const close = el.querySelector<HTMLButtonElement>('.fuel-load-import__actions button')!;
    expect(close.disabled).toBe(true);
    close.click();
    expect(closed).not.toHaveBeenCalled();
  });

  it('shows the message of an unavailable corporate database', async () => {
    const { el, pick } = await setup(() =>
      throwError(() => new HttpErrorResponse({ status: 503, error: {} })),
    );

    await pick(`${FUEL_LOADS_CSV_HEADER}\n${VALID_LINE}`);

    expect(el.querySelector('[role="alert"]')?.textContent).toContain('no está disponible');
  });

  it('shows the validation message of the rows when the API answers 400', async () => {
    const { el, pick } = await setup(() =>
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { errors: { rows: ['Máximo 500 filas por solicitud.'] } },
          }),
      ),
    );

    await pick(`${FUEL_LOADS_CSV_HEADER}\n${VALID_LINE}`);

    expect(el.querySelector('[role="alert"]')?.textContent).toContain(
      'Máximo 500 filas por solicitud.',
    );
  });

  it('closes on the button and clears the previous result when it opens again', async () => {
    const { fixture, el, closed, pick } = await setup();
    await pick(`${FUEL_LOADS_CSV_HEADER}\n${VALID_LINE}`);

    el.querySelector<HTMLButtonElement>('.fuel-load-import__actions button')!.click();
    expect(closed).toHaveBeenCalledTimes(1);

    fixture.componentRef.setInput('open', false);
    await fixture.whenStable();
    expect(el.querySelector('dialog')?.open).toBe(false);
    fixture.componentRef.setInput('open', true);
    await fixture.whenStable();
    expect(el.querySelector('.fuel-load-import__result')).toBeNull();
  });

  it('downloads the template as UTF-8 with BOM', async () => {
    const { el } = await setup();
    const blobs: Blob[] = [];
    URL.createObjectURL = vi.fn((blob: Blob | MediaSource) => {
      blobs.push(blob as Blob);
      return 'blob:x';
    });
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const button = Array.from(el.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Descargar plantilla',
    )!;
    button.click();

    expect(click).toHaveBeenCalled();
    const bytes = new Uint8Array(await blobs[0].arrayBuffer());
    expect(Array.from(bytes.slice(0, 3))).toEqual([0xef, 0xbb, 0xbf]);
    click.mockRestore();
  });
});
