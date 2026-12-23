import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { CompanyUser, CreatedCompanyUser } from '../client.model';
import { ClientsService } from '../clients.service';
import { ClientUsers } from './client-users';

const user: CompanyUser = {
  id: 'u1',
  email: 'ana@empresa-a.mx',
  name: 'Ana López',
  createdAt: '2026-12-09T12:00:00',
  createdBy: 'superadmin1',
};

const created: CreatedCompanyUser = {
  id: 'u2',
  email: 'beto@empresa-a.mx',
  name: 'Beto Ruiz',
  temporaryPassword: 'Tmp-Pass#2345abc',
};

describe('ClientUsers', () => {
  beforeAll(() => {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
  });

  function setup(
    options: {
      listUsers?: () => Observable<CompanyUser[]>;
      createUser?: () => Observable<CreatedCompanyUser>;
      removeUser?: () => Observable<void>;
    } = {},
  ) {
    const service = {
      list: vi.fn(() =>
        of([{ id: 'c1', externalId: 'empresa-a', name: 'Empresa A', activatedAt: '2026-12-08' }]),
      ),
      listUsers: vi.fn(options.listUsers ?? (() => of([user]))),
      createUser: vi.fn(options.createUser ?? (() => of(created))),
      removeUser: vi.fn(options.removeUser ?? (() => of(undefined))),
    };
    TestBed.configureTestingModule({
      imports: [ClientUsers],
      providers: [
        provideRouter([]),
        { provide: ClientsService, useValue: service },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: 'c1' }) } },
        },
      ],
    });
    const fixture = TestBed.createComponent(ClientUsers);
    return { fixture, el: fixture.nativeElement as HTMLElement, service };
  }

  function fill(el: HTMLElement, id: string, value: string): void {
    const input = el.querySelector(`#${id}`) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  function button(el: HTMLElement, text: string): HTMLButtonElement | undefined {
    return Array.from(el.querySelectorAll('button')).find(
      (item) => item.textContent?.trim() === text,
    );
  }

  it('lists the users of the client under its name', async () => {
    const { fixture, el } = setup();
    await fixture.whenStable();

    expect(el.querySelector('h1')?.textContent).toContain('Usuarios de Empresa A');
    const row = el.querySelector('tbody tr');
    expect(row?.textContent).toContain('Ana López');
    expect(row?.textContent).toContain('ana@empresa-a.mx');
    expect(row?.textContent).toContain('09/12/2026');
  });

  it('creates a user and shows the temporary password once', async () => {
    const { fixture, el, service } = setup();
    await fixture.whenStable();

    fill(el, 'user-email', 'beto@empresa-a.mx');
    fill(el, 'user-first-name', 'Beto');
    fill(el, 'user-last-name', 'Ruiz');
    el.querySelector('form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(service.createUser).toHaveBeenCalledWith('c1', {
      email: 'beto@empresa-a.mx',
      firstName: 'Beto',
      lastName: 'Ruiz',
    });
    expect(el.textContent).toContain('Tmp-Pass#2345abc');
    expect(service.listUsers).toHaveBeenCalledTimes(2);

    button(el, 'Ya la compartí')?.click();
    await fixture.whenStable();
    expect(el.textContent).not.toContain('Tmp-Pass#2345abc');
  });

  it('asks before leaving while the temporary password is on screen', async () => {
    const { fixture, el } = setup();
    await fixture.whenStable();
    const component = fixture.componentInstance;
    expect(component.canLeave()).toBe(true);

    fill(el, 'user-email', 'ana@demo.mx');
    fill(el, 'user-first-name', 'Ana');
    fill(el, 'user-last-name', 'López');
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    const answer = component.canLeave();
    await fixture.whenStable();
    expect(el.textContent).toContain('Salir sin la contraseña');
    button(el, 'Salir de todos modos')?.click();
    await expect(answer).resolves.toBe(true);
  });

  it('asks before replacing a temporary password that was not shared', async () => {
    const { fixture, el, service } = setup();
    await fixture.whenStable();
    const send = async () => {
      fill(el, 'user-email', 'beto@empresa-a.mx');
      fill(el, 'user-first-name', 'Beto');
      fill(el, 'user-last-name', 'Ruiz');
      el.querySelector('form')!.dispatchEvent(new Event('submit'));
      await fixture.whenStable();
    };

    await send();
    await send();
    expect(el.textContent).toContain('La contraseña temporal de Beto Ruiz');
    const dialog = button(el, 'Dar de alta de todos modos')!.closest('dialog')!;
    Array.from(dialog.querySelectorAll('button'))
      .find((item) => item.textContent?.trim() === 'Cancelar')!
      .click();
    await fixture.whenStable();

    expect(service.createUser).toHaveBeenCalledTimes(1);
    expect(el.textContent).toContain('Tmp-Pass#2345abc');
    expect((el.querySelector('#user-email') as HTMLInputElement).value).toBe('beto@empresa-a.mx');

    await send();
    button(el, 'Dar de alta de todos modos')!.click();
    await fixture.whenStable();

    expect(service.createUser).toHaveBeenCalledTimes(2);
  });

  it('keeps the previous password when the replacing user cannot be created', async () => {
    let calls = 0;
    const { fixture, el } = setup({
      createUser: () => (calls++ === 0 ? of(created) : throwError(() => new Error('boom'))),
    });
    await fixture.whenStable();
    const send = async () => {
      fill(el, 'user-email', 'beto@empresa-a.mx');
      fill(el, 'user-first-name', 'Beto');
      fill(el, 'user-last-name', 'Ruiz');
      el.querySelector('form')!.dispatchEvent(new Event('submit'));
      await fixture.whenStable();
    };

    await send();
    await send();
    button(el, 'Dar de alta de todos modos')!.click();
    await fixture.whenStable();

    expect(el.querySelector('[role="alert"]')?.textContent).toContain('No se pudo dar de alta');
    expect(el.textContent).toContain('Tmp-Pass#2345abc');
  });

  it('does not call the API when the form is invalid', async () => {
    const { fixture, el, service } = setup();
    await fixture.whenStable();

    fill(el, 'user-email', 'no-es-correo');
    el.querySelector('form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(service.createUser).not.toHaveBeenCalled();
    expect(el.textContent).toContain('Captura un correo válido.');
  });

  it('shows the conflict returned by the API', async () => {
    const { fixture, el } = setup({
      createUser: () =>
        throwError(
          () =>
            new HttpErrorResponse({
              status: 409,
              error: { detail: 'Ya existe un usuario con ese correo.' },
            }),
        ),
    });
    await fixture.whenStable();

    fill(el, 'user-email', 'ana@empresa-a.mx');
    fill(el, 'user-first-name', 'Ana');
    fill(el, 'user-last-name', 'López');
    el.querySelector('form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(el.querySelector('[role="alert"]')?.textContent).toContain(
      'Ya existe un usuario con ese correo.',
    );
  });

  it('removes a user after confirming', async () => {
    const { fixture, el, service } = setup();
    await fixture.whenStable();

    button(el, 'Quitar acceso')?.click();
    await fixture.whenStable();
    const dialog = el.querySelector('dialog') as HTMLDialogElement;
    expect(dialog.open).toBe(true);
    expect(dialog.textContent).toContain('Ana López');

    Array.from(dialog.querySelectorAll('button'))
      .find((item) => item.textContent?.trim() === 'Quitar acceso')
      ?.click();
    await fixture.whenStable();

    expect(service.removeUser).toHaveBeenCalledWith('c1', 'u1');
    expect(dialog.open).toBe(false);
  });

  it('shows an error when the users cannot be loaded', async () => {
    const { fixture, el } = setup({ listUsers: () => throwError(() => new Error('boom')) });
    await fixture.whenStable();

    expect(el.textContent).toContain('No se pudieron cargar los usuarios del cliente.');
  });
});
