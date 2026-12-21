import { HttpErrorResponse } from '@angular/common/http';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { ExportButton } from './export-button';

@Component({
  imports: [ExportButton],
  template: `<app-export-button [source]="source" fileName="cargas.csv" />`,
})
class Host {
  source = () => of(new Blob(['a'], { type: 'text/csv' }));
}

describe('ExportButton', () => {
  async function setup(source?: () => ReturnType<Host['source']>) {
    const fixture = TestBed.createComponent(Host);
    if (source) {
      fixture.componentInstance.source = source;
    }
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);
    await fixture.whenStable();
    return { fixture, el: fixture.nativeElement as HTMLElement, click };
  }

  afterEach(() => vi.restoreAllMocks());

  it('saves the file the API returns with the given name', async () => {
    const { fixture, el, click } = await setup();
    el.querySelector('button')!.click();
    await fixture.whenStable();

    expect(click).toHaveBeenCalledTimes(1);
    expect(URL.createObjectURL).toHaveBeenCalled();
  });

  it('shows the error and keeps the button usable when the export fails', async () => {
    const { fixture, el, click } = await setup(() =>
      throwError(() => new HttpErrorResponse({ status: 500 })),
    );
    el.querySelector('button')!.click();
    await fixture.whenStable();

    expect(click).not.toHaveBeenCalled();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('No se pudo exportar');
    expect(el.querySelector('button')?.disabled).toBe(false);
  });
});
