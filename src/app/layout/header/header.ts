import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-header',
  styleUrl: './header.scss',
  templateUrl: './header.html',
})
export class Header {
  readonly menuOpen = input(false);
  readonly menuToggle = output();
}
