import {
  Directive,
  ElementRef,
  Injector,
  afterNextRender,
  effect,
  inject,
  input,
} from '@angular/core';

/**
 * Brings an editor that opens away from the clicked control into view and moves the focus to its
 * first field. It runs again when the bound value changes, e.g. another row is chosen.
 */
@Directive({ selector: '[appReveal]' })
export class Reveal {
  readonly appReveal = input.required<unknown>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  constructor() {
    effect(() => {
      this.appReveal();
      afterNextRender(
        () => {
          const element = this.host.nativeElement;
          element.scrollIntoView?.({ block: 'start', behavior: 'smooth' });
          element
            .querySelector<HTMLElement>('input, select, textarea')
            ?.focus({ preventScroll: true });
        },
        { injector: this.injector },
      );
    });
  }
}
