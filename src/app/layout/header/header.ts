import { Component, input, output } from '@angular/core';
import { CompanySelector } from '../company-selector/company-selector';

@Component({
  imports: [CompanySelector],
  selector: 'app-header',
  styleUrl: './header.scss',
  templateUrl: './header.html',
})
export class Header {
  readonly menuOpen = input(false);
  readonly menuToggle = output();
}
