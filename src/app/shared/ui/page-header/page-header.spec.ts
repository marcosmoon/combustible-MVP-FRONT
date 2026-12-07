import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PageHeader } from './page-header';

@Component({
  imports: [PageHeader],
  template: `<app-page-header title="Vehículos"
    ><button actions type="button">Nuevo</button></app-page-header
  >`,
})
class Host {}

describe('PageHeader', () => {
  it('renders the title as h1 and projects the actions', async () => {
    TestBed.configureTestingModule({ imports: [Host] });
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('h1')?.textContent).toContain('Vehículos');
    expect(el.querySelector('.page-header__actions button')?.textContent).toContain('Nuevo');
  });
});
