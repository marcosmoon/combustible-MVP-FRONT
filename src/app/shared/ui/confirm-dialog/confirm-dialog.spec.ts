import { TestBed } from '@angular/core/testing';
import { ConfirmDialog } from './confirm-dialog';

describe('ConfirmDialog', () => {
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
    TestBed.configureTestingModule({ imports: [ConfirmDialog] });
    const fixture = TestBed.createComponent(ConfirmDialog);
    fixture.componentRef.setInput('title', 'Quitar acceso');
    fixture.componentRef.setInput('message', '¿Quitar a Ana?');
    fixture.componentRef.setInput('confirmLabel', 'Quitar');
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, el, dialog: el.querySelector('dialog') as HTMLDialogElement };
  }

  it('opens and closes with the open input', async () => {
    const { fixture, dialog } = await setup();
    expect(dialog.open).toBe(false);

    fixture.componentRef.setInput('open', true);
    await fixture.whenStable();
    expect(dialog.open).toBe(true);

    fixture.componentRef.setInput('open', false);
    await fixture.whenStable();
    expect(dialog.open).toBe(false);
  });

  it('is labelled by its title and emits the chosen action', async () => {
    const { fixture, el, dialog } = await setup();
    let confirmed = 0;
    let cancelled = 0;
    fixture.componentInstance.confirmed.subscribe(() => confirmed++);
    fixture.componentInstance.cancelled.subscribe(() => cancelled++);

    expect(dialog.getAttribute('aria-labelledby')).toBe('confirm-dialog-title');
    const [cancel, confirm] = Array.from(el.querySelectorAll('button'));
    confirm.click();
    cancel.click();

    expect(confirmed).toBe(1);
    expect(cancelled).toBe(1);
  });
});
