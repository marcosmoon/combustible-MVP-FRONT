import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
  signal,
} from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from '../header/header';
import { Sidebar } from '../sidebar/sidebar';

@Component({
  imports: [RouterOutlet, Header, Sidebar],
  selector: 'app-shell',
  host: { '(document:keydown.escape)': 'onEscape()' },
  styleUrl: './shell.scss',
  templateUrl: './shell.html',
})
export class Shell {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  protected readonly menuOpen = signal(false);
  protected readonly isMobile = signal(false);

  constructor() {
    const query = window.matchMedia('(max-width: 767px)');
    this.isMobile.set(query.matches);
    const onChange = (event: MediaQueryListEvent): void => {
      this.isMobile.set(event.matches);
      if (!event.matches) {
        this.menuOpen.set(false);
      }
    };
    query.addEventListener('change', onChange);
    inject(DestroyRef).onDestroy(() => query.removeEventListener('change', onChange));
  }

  protected toggleMenu(): void {
    if (this.menuOpen()) {
      this.closeMenu();
      return;
    }
    this.menuOpen.set(true);
    afterNextRender(
      () => this.host.nativeElement.querySelector<HTMLElement>('app-sidebar a')?.focus(),
      {
        injector: this.injector,
      },
    );
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  protected onEscape(): void {
    if (!this.menuOpen() || !this.isMobile()) {
      return;
    }
    this.closeMenu();
    this.host.nativeElement.querySelector<HTMLElement>('.header__menu')?.focus();
  }
}
