import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { ExternalSource, SyncRun, SyncStatus } from '../external-source.model';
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

function source(lastRun: SyncRun | null): ExternalSource {
  return { code: 'conuee', name: 'CONUEE', canDownload: false, canUpload: true, lastRun };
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

  it('renders the row with the Spanish status and counts', async () => {
    const fixture = setup({ list: () => of([source(run('NoChanges'))]) });
    await fixture.whenStable();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('CONUEE');
    expect(text).toContain('Sin cambios');
    expect(text).toContain('7 importados / 2 no aplicables / 1 descartados / 10 total');
  });

  it('uploads the selected file and polls until the run is terminal, then refreshes the list', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    const getRun = vi
      .fn<(code: string, id: string) => Observable<SyncRun>>()
      .mockReturnValueOnce(of(run('Running')))
      .mockReturnValueOnce(of(run('Succeeded', { finishedAt: '2026-01-02T10:01:00Z' })));
    const list = vi
      .fn<() => Observable<ExternalSource[]>>()
      .mockReturnValueOnce(of([source(null)]))
      .mockReturnValue(of([source(run('Succeeded', { finishedAt: '2026-01-02T10:01:00Z' }))]));
    const upload = vi.fn().mockReturnValue(of(run('Requested')));
    const fixture = setup({ list, upload, getRun });
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    const input = el.querySelector('input[type=file]') as HTMLInputElement;
    const file = new File(['a,b'], 'catalogo_rendimientos_2026.csv', { type: 'text/csv' });
    selectFile(input, file);
    await fixture.whenStable();
    expect(upload).toHaveBeenCalledWith('conuee', file);
    expect(el.querySelector('button')?.disabled).toBe(true);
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
    expect(el.querySelector('button')?.disabled).toBe(false);
  });

  it('resumes polling when the last run is still active', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    const getRun = vi.fn().mockReturnValue(of(run('Failed', { errorMessage: 'Archivo inválido' })));
    const failed = run('Failed', { errorMessage: 'Archivo inválido' });
    const list = vi
      .fn<() => Observable<ExternalSource[]>>()
      .mockReturnValueOnce(of([source(run('Running'))]))
      .mockReturnValue(of([source(failed)]));
    const fixture = setup({ list, getRun });
    await fixture.whenStable();

    vi.advanceTimersByTime(3000);
    await fixture.whenStable();
    expect(getRun).toHaveBeenCalledWith('conuee', 'r1');
  });

  it('requests a sync, shows the summary and blocks the button while it runs', async () => {
    const requestSync = vi.fn().mockReturnValue(of(run('Running', { summary: 'Estaciones: 2' })));
    const cne = { ...source(null), code: 'cne', canDownload: true, canUpload: false };
    const fixture = setup({ list: () => of([cne]), requestSync });
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('input[type=file]')).toBeNull();
    el.querySelector('button')?.click();
    await fixture.whenStable();

    expect(requestSync).toHaveBeenCalledWith('cne');
    expect(el.querySelector('button')?.disabled).toBe(true);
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
      list: () => of([source(null)]),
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
