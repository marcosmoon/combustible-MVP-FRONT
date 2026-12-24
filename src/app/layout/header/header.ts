import { Component, inject, input, output } from '@angular/core';
import { SessionService } from '../../core/auth/session.service';
import { ThemeService } from '../../core/theme/theme.service';
import { Icon } from '../../shared/ui/icon/icon';
import { CompanySelector } from '../company-selector/company-selector';

@Component({
  imports: [CompanySelector, Icon],
  selector: 'app-header',
  styleUrl: './header.scss',
  templateUrl: './header.html',
})
export class Header {
  readonly menuOpen = input(false);
  readonly menuToggle = output();
  protected readonly session = inject(SessionService);

  protected readonly themes = inject(ThemeService);

  protected logout(): void {
    void this.session.logout();
  }
}
