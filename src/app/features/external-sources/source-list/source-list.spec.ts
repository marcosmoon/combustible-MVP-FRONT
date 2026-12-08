import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, of, Subject, throwError } from 'rxjs';
import { ExternalSource, PagedSyncErrors, SyncRun, SyncStatus } from '../external-source.model';
import { ExternalSourcesService } from '../external-sources.service';
import { SourceList } from './source-list';

function run(status: SyncStatus, overrides: Partial<SyncRun> = {}): SyncRun {
  return {
    id: 'r1',
    sourceCode: 'conuee',
    status,
    requestedAt: '2026-01-02T10:00:00Z',
    startedAt: null,
    finishedAt: null,
    totalRows: 10,
    importedCount: 7,
    notApplicableCount: 2,
    discardedCount: 1,
    errorMessage: null,
    summary: null,
    ...overrides,
  };
}

function source(overrides: Partial<ExternalSource> = {}): ExternalSource {
  return {
    code: 'conuee',
    name: 'CONUEE',
    canDownload: false,
    canUpload: true,
    dailyAt: null,
    lastRun: null,
    lastSuccess: null,
    publishedOn: null,
    catalogYear: null,
    ...overrides,
  };
}

function button(el: HTMLElement, text: string): HTMLButtonElement | undefined {
  return Array.from(el.querySelectorAll('button')).find((candidate) =>
    candidate.textContent?.includes(text),
  );
}

function errorsPage(): PagedSyncErrors {
  return {
    items: [
      {
        id: 'e1',
        fileName: 'catalogo_rendimientos_2026.csv',
        rowNumber: 12,
        reason: 'Registro inválido',
        rawLine: 'A,B',
      },
      {
        id: 'e2',
        fileName: 'catalogo_rendimientos_2026.csv',
        rowNumber: 40,
        reason: 'Duplicado',
        rawLine: 'A,B',
      },
    ],
    page: 1,
    pageSize: 50,
    total: 2,
  };
}

function selectFile(input: HTMLInputElement, file: File): void {
  Object.defineProperty(input, 'files', { value: { length: 1, item: () => file } });
  input.dispatchEvent(new Event('change'));
}

describe('SourceList', () => {
  afterEach(() => vi.useRealTimers());

  function setup(service: Partial<ExternalSourcesService>) {
    TestBed.configureTestingModule({
      imports: [SourceList],
      providers: [{ provide: ExternalSourcesService, useValue: service }],
    });
    const fixture = TestBed.createComponent(SourceList);
    return fixture;
  }

  it('renders the row with the Spanish status, counts, schedule and last success', async () => {
    const lastSuccess = run('Succeeded', { finishedAt: '2026-12-07T02:30:00' });
    const lastRun = run('NoChanges', { discardedCount: 0 });
    const fixture = setup({
      list: () =>
        of([source({ dailyAt: '19:00:00', lastRun, lastSuccess, publishedOn: '2026-12-06' })]),
    });
    await fixture.whenStable();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('CONUEE');
    expect(text).toContain('Diaria 19:00');
    expect(text).toContain('Sin cambios');
    expect(text).toContain('7 importados / 2 no aplicables / 0 descartados / 10 total');
    expect(text).toContain('06/12/2026');
  });

  it('shows the catalog year as the publication date for CONUEE and hides the errors button', async () => {
    const fixture = setup({
      list: () =>
        of([
          source({
            lastRun: run('Succeeded', { discardedCount: 0 }),
            lastSuccess: run('Succeeded', { finishedAt: '2026-12-07T02:30:00' }),
            catalogYear: 2026,
          }),
        ]),
    });
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Catálogo 2026');
    expect(button(el, 'Ver errores')).toBeUndefined();
  });

  it('separates the last result from the last successful sync', async () => {
    const failed = run('Failed', {
      errorMessage: 'No se pudo descargar places.xml',
      discardedCount: 0,
      finishedAt: '2026-12-08T19:05:00',
    });
    const lastSuccess = run('Succeeded', { finishedAt: '2026-12-07T02:30:00' });
    const fixture = setup({
      list: () => of([source({ code: 'cne', name: 'CNE', lastRun: failed, lastSuccess })]),
    });
    await fixture.whenStable();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Fallida');
    expect(text).toContain('No se pudo descargar places.xml');
    expect(text).toContain('07/12/2026 02:30');
    expect(text).toContain('08/12/2026 19:05');
  });

  it('loads and collapses the errors of the last run with the record and the reason', async () => {
    const listErrors = vi.fn().mockReturnValue(of(errorsPage()));
    const fixture = setup({
      list: () => of([source({ lastRun: run('Succeeded', { discardedCount: 2 }) })]),
      listErrors,
    });
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    button(el, 'Ver errores (2)')?.click();
    await fixture.whenStable();

    expect(listErrors).toHaveBeenCalledWith('conuee', 'r1', 1, 50);
    expect(el.textContent).toContain('Errores de la última sincronización');
    expect(el.textContent).toContain('catalogo_rendimientos_2026.csv');
    expect(el.textContent).toContain('12');
    expect(el.textContent).toContain('Registro inválido');
    expect(el.textContent).toContain('Duplicado');

    button(el, 'Ocultar errores')?.click();
    await fixture.whenStable();
    expect(el.querySelector('.errors-table')).toBeNull();
  });

  it('loads the next page of errors of the last run', async () => {
    const page1: PagedSyncErrors = {
      items: [{ id: 'e1', fileName: 'a.csv', rowNumber: 1, reason: 'Motivo A', rawLine: null }],
      page: 1,
      pageSize: 50,
      total: 2,
    };
    const page2: PagedSyncErrors = {
      items: [{ id: 'e2', fileName: 'b.csv', rowNumber: 2, reason: 'Motivo B', rawLine: null }],
      page: 2,
      pageSize: 50,
      total: 2,
    };
    const listErrors = vi.fn().mockReturnValueOnce(of(page1)).mockReturnValueOnce(of(page2));
    const fixture = setup({
      list: () => of([source({ lastRun: run('Succeeded', { discardedCount: 2 }) })]),
      listErrors,
    });
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    button(el, 'Ver errores (2)')?.click();
    await fixture.whenStable();
    expect(el.textContent).toContain('Mostrando 1 de 2 errores.');

    button(el, 'Cargar más')?.click();
    await fixture.whenStable();

    expect(listErrors).toHaveBeenLastCalledWith('conuee', 'r1', 2, 50);
    expect(el.textContent).toContain('Motivo A');
    expect(el.textContent).toContain('Motivo B');
    expect(el.textContent).not.toContain('Mostrando');
    expect(button(el, 'Cargar más')).toBeUndefined();
  });

  it('ignores a stale errors response when another run is expanded', async () => {
    const pending = new Subject<PagedSyncErrors>();
    const listErrors = vi
      .fn<(code: string, runId: string) => Observable<PagedSyncErrors>>()
      .mockReturnValueOnce(pending)
      .mockReturnValueOnce(
        of({
          items: [{ id: 'e2', fileName: 'b.csv', rowNumber: 4, reason: 'Motivo B', rawLine: null }],
          page: 1,
          pageSize: 50,
          total: 1,
        }),
      );
    const conuee = source({ lastRun: run('Succeeded', { id: 'a1' }) });
    const cne = source({
      code: 'cne',
      name: 'CNE',
      canDownload: true,
      canUpload: false,
      lastRun: run('Succeeded', { id: 'b1' }),
    });
    const fixture = setup({ list: () => of([conuee, cne]), listErrors });
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    button(el, 'Ver errores (1)')?.click();
    await fixture.whenStable();
    button(el, 'Ver errores (1)')?.click();
    await fixture.whenStable();
    pending.next(errorsPage());
    pending.complete();
    await fixture.whenStable();

    expect(el.textContent).toContain('b.csv');
    expect(el.textContent).not.toContain('catalogo_rendimientos_2026.csv');
  });

  it('uploads the selected file and polls until the run is terminal, then refreshes the list', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    const getRun = vi
      .fn<(code: string, id: string) => Observable<SyncRun>>()
      .mockReturnValueOnce(of(run('Running')))
      .mockReturnValueOnce(of(run('Succeeded', { finishedAt: '2026-01-02T10:01:00' })));
    const list = vi
      .fn<() => Observable<ExternalSource[]>>()
      .mockReturnValueOnce(of([source()]))
      .mockReturnValue(
        of([source({ lastRun: run('Succeeded', { finishedAt: '2026-01-02T10:01:00' }) })]),
      );
    const upload = vi.fn().mockReturnValue(of(run('Requested', { discardedCount: 0 })));
    const fixture = setup({ list, upload, getRun });
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    const input = el.querySelector('input[type=file]') as HTMLInputElement;
    const file = new File(['a,b'], 'catalogo_rendimientos_2026.csv', { type: 'text/csv' });
    selectFile(input, file);
    await fixture.whenStable();
    expect(upload).toHaveBeenCalledWith('conuee', file);
    expect(button(el, 'Importar archivo')?.disabled).toBe(true);
    expect(el.textContent).toContain('Solicitada');

    vi.advanceTimersByTime(3000);
    await fixture.whenStable();
    expect(el.textContent).toContain('En curso');
    expect(list).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(3000);
    await fixture.whenStable();
    expect(getRun).toHaveBeenCalledTimes(2);
    expect(list).toHaveBeenCalledTimes(2);
    expect(el.textContent).toContain('Exitosa');
    expect(button(el, 'Importar archivo')?.disabled).toBe(false);
  });

  it('resumes polling when the last run is still active', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    const getRun = vi.fn().mockReturnValue(of(run('Failed', { errorMessage: 'Archivo inválido' })));
    const failed = run('Failed', { errorMessage: 'Archivo inválido' });
    const list = vi
      .fn<() => Observable<ExternalSource[]>>()
      .mockReturnValueOnce(of([source({ lastRun: run('Running') })]))
      .mockReturnValue(of([source({ lastRun: failed })]));
    const fixture = setup({ list, getRun });
    await fixture.whenStable();

    vi.advanceTimersByTime(3000);
    await fixture.whenStable();
    expect(getRun).toHaveBeenCalledWith('conuee', 'r1');
  });

  it('refreshes the list when polling fails', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    const getRun = vi.fn().mockReturnValue(throwError(() => new Error('boom')));
    const list = vi
      .fn<() => Observable<ExternalSource[]>>()
      .mockReturnValueOnce(of([source({ lastRun: run('Running') })]))
      .mockReturnValue(of([source({ lastRun: run('Failed') })]));
    const fixture = setup({ list, getRun });
    await fixture.whenStable();

    vi.advanceTimersByTime(3000);
    await fixture.whenStable();

    expect(getRun).toHaveBeenCalledWith('conuee', 'r1');
    expect(list).toHaveBeenCalledTimes(2);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Fallida');
  });

  it('requests a sync, shows the summary and blocks the button while it runs', async () => {
    const requestSync = vi.fn().mockReturnValue(of(run('Running', { summary: 'Estaciones: 2' })));
    const cne = source({
      code: 'cne',
      name: 'CNE',
      canDownload: true,
      canUpload: false,
      dailyAt: '19:00:00',
    });
    const fixture = setup({ list: () => of([cne]), requestSync });
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('input[type=file]')).toBeNull();
    button(el, 'Sincronizar ahora')?.click();
    await fixture.whenStable();

    expect(requestSync).toHaveBeenCalledWith('cne');
    expect(button(el, 'Sincronizar ahora')?.disabled).toBe(true);
    expect(el.textContent).toContain('Estaciones: 2');
  });

  it('shows the error notice when the list fails', async () => {
    const fixture = setup({ list: () => throwError(() => new Error('boom')) });
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('app-api-error-notice')).not.toBeNull();
    expect(el.querySelector('table')).not.toBeNull();
  });

  it('shows the API detail when the upload is rejected', async () => {
    const error = new HttpErrorResponse({ status: 400, error: { detail: 'Archivo inválido.' } });
    const fixture = setup({
      list: () => of([source()]),
      upload: () => throwError(() => error),
    });
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    const input = el.querySelector('input[type=file]') as HTMLInputElement;
    selectFile(input, new File(['x'], 'x.csv'));
    await fixture.whenStable();

    expect(el.querySelector('app-api-error-notice')?.textContent).toContain('Archivo inválido.');
  });
});
