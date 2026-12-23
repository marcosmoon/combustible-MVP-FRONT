import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
  computed,
  effect,
  signal,
  untracked,
} from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { SessionService } from '../../core/auth/session.service';
import { SelectedCompanyService } from '../../core/selected-company/selected-company.service';
import { CompanyBanner } from '../company-banner/company-banner';
import { Header } from '../header/header';
import { Sidebar } from '../sidebar/sidebar';

/** Sections that show one company's data, with the list each one goes back to. */
const COMPANY_SECTIONS: Readonly<Record<string, string>> = {
  alerts: '/alerts',
  assignments: '/assignments',
  drivers: '/drivers',
  'fuel-loads': '/fuel-loads',
  locations: '/locations',
  'report-periods': '/report-periods',
  reports: '/reports/spend',
  routes: '/routes',
  rules: '/rules',
  trips: '/trips',
  vehicles: '/vehicles',
};

@Component({
  imports: [CompanyBanner, RouterOutlet, Header, Sidebar],
  selector: 'app-shell',
  host: { '(document:keydown.escape)': 'onEscape()' },
  styleUrl: './shell.scss',
  templateUrl: './shell.html',
})
export class Shell {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly router = inject(Router);
  private readonly selectedCompany = inject(SelectedCompanyService);
  private readonly session = inject(SessionService);
  private lastCompanyId = this.selectedCompany.companyId();

  /** A superadmin acting as a client gets a different color scheme so it is obvious. */
  protected readonly operatingAsClient = computed(
    () => this.session.isSuperadmin() && this.selectedCompany.companyId() !== null,
  );
  protected readonly menuOpen = signal(false);
  protected readonly isMobile = signal(false);

  constructor() {
    effect(() => this.leaveCompanyScreen(this.selectedCompany.companyId()));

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

  /** Detail screens and stale lists belong to the previous company: go back to the section list. */
  private leaveCompanyScreen(companyId: string | null): void {
    if (companyId === this.lastCompanyId) {
      return;
    }
    this.lastCompanyId = companyId;
    untracked(() => {
      const section = this.router.url.split(/[/?#]/)[1];
      const list = COMPANY_SECTIONS[section];
      if (list === undefined) {
        return;
      }
      void this.router.navigateByUrl(companyId === null ? '/company-required' : list);
    });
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
