import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormField, form, required } from '@angular/forms/signals';
import { FormFieldWrapper } from './form-field';

@Component({
  imports: [FormField, FormFieldWrapper],
  template: `
    <app-form-field
      label="Marca"
      fieldId="brand"
      hint="Como aparece en la factura"
      [field]="f.brand"
      [serverErrors]="server()"
    >
      <input id="brand" type="text" [formField]="f.brand" />
    </app-form-field>
  `,
})
class Host {
  readonly model = signal({ brand: '' });
  readonly f = form(this.model, (path) => required(path.brand));
  readonly server = signal<string[]>([]);
}

describe('FormFieldWrapper', () => {
  async function setup() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, el, input: el.querySelector('#brand') as HTMLInputElement };
  }

  it('associates the label with the control and shows the hint', async () => {
    const { el, input } = await setup();
    expect(el.querySelector('label')?.getAttribute('for')).toBe('brand');
    expect(el.querySelector('label')?.textContent).toContain('Marca');
    expect(el.querySelector('#brand-hint')?.textContent).toContain('Como aparece');
    expect(input.getAttribute('aria-describedby')).toBe('brand-hint');
    expect(input.getAttribute('aria-invalid')).toBe('false');
  });

  it('shows field errors only once touched, linked with aria-describedby', async () => {
    const { fixture, el, input } = await setup();
    expect(el.querySelector('.form-field__errors')).toBeNull();

    input.dispatchEvent(new Event('blur'));
    await fixture.whenStable();

    expect(el.querySelector('#brand-error')?.textContent).toContain('obligatorio');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe('brand-hint brand-error');
  });

  it('shows server errors immediately', async () => {
    const { fixture, el } = await setup();
    fixture.componentInstance.server.set(['Ya existe.']);
    await fixture.whenStable();
    expect(el.querySelector('#brand-error')?.textContent).toContain('Ya existe.');
  });
});
