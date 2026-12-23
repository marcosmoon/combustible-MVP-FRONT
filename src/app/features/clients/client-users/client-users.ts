import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormField, email, form, maxLength, required, submit } from '@angular/forms/signals';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { ApiValidationProblem } from '../../../shared/api-error-notice/api-validation-problem';
import { ConfirmDialog } from '../../../shared/ui/confirm-dialog/confirm-dialog';
import { DataTable } from '../../../shared/ui/data-table/data-table';
import {
  TableAction,
  TableActionEvent,
  TableColumn,
} from '../../../shared/ui/data-table/data-table.model';
import { FormFieldWrapper } from '../../../shared/ui/form-field/form-field';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { CompanyUser, CreateCompanyUserRequest, CreatedCompanyUser } from '../client.model';
import { ClientsService } from '../clients.service';

const EMPTY_VALUE: CreateCompanyUserRequest = { email: '', firstName: '', lastName: '' };
const CREATE_ERROR = 'No se pudo dar de alta el usuario. Intenta de nuevo.';
const REMOVE_ERROR = 'No se pudo quitar el acceso. Intenta de nuevo.';
const MAX_NAME_LENGTH = 100;

@Component({
  imports: [
    ApiErrorNotice,
    ConfirmDialog,
    DataTable,
    FormField,
    FormFieldWrapper,
    PageHeader,
    RouterLink,
  ],
  selector: 'app-client-users',
  host: { '(window:beforeunload)': 'onBeforeUnload($event)' },
  styleUrl: './client-users.scss',
  templateUrl: './client-users.html',
})
export class ClientUsers {
  private readonly service = inject(ClientsService);
  private readonly clientId = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';

  protected readonly clients = rxResource({ stream: () => this.service.list() });
  protected readonly users = rxResource({ stream: () => this.service.listUsers(this.clientId) });
  protected readonly usersFailed = computed(() => this.users.error() !== undefined);
  protected readonly title = computed(() => {
    const client = this.clients.hasValue()
      ? this.clients.value().find((item) => item.id === this.clientId)
      : undefined;
    return client ? `Usuarios de ${client.name}` : 'Usuarios del cliente';
  });

  protected readonly columns: TableColumn<CompanyUser>[] = [
    { id: 'name', header: 'Nombre', value: (user) => user.name },
    { id: 'email', header: 'Correo', value: (user) => user.email },
    { id: 'createdAt', header: 'Alta', value: (user) => user.createdAt, format: 'date' },
    { id: 'createdBy', header: 'Dado de alta por', value: (user) => user.createdBy },
  ];
  protected readonly actions: TableAction<CompanyUser>[] = [
    { id: 'remove', label: 'Quitar acceso', variant: 'danger' },
  ];
  protected readonly trackById = (user: CompanyUser): string => user.id;

  protected readonly created = signal<CreatedCompanyUser | null>(null);
  protected readonly copied = signal(false);
  protected readonly createError = signal<string | null>(null);
  protected readonly serverErrors = signal<Record<string, string[]>>({});

  protected readonly toRemove = signal<CompanyUser | null>(null);
  protected readonly removing = signal(false);
  protected readonly removeError = signal<string | null>(null);

  protected readonly leaving = signal(false);
  private answerLeave: ((leave: boolean) => void) | null = null;

  protected readonly replacing = signal(false);
  private answerReplace: ((replace: boolean) => void) | null = null;

  private readonly value = signal<CreateCompanyUserRequest>({ ...EMPTY_VALUE });
  protected readonly form = form(this.value, (path) => {
    required(path.email, { message: 'Captura el correo.' });
    email(path.email, { message: 'Captura un correo válido.' });
    required(path.firstName, { message: 'Captura el nombre.' });
    maxLength(path.firstName, MAX_NAME_LENGTH, {
      message: `El nombre no puede tener más de ${MAX_NAME_LENGTH} caracteres.`,
    });
    required(path.lastName, { message: 'Captura los apellidos.' });
    maxLength(path.lastName, MAX_NAME_LENGTH, {
      message: `Los apellidos no pueden tener más de ${MAX_NAME_LENGTH} caracteres.`,
    });
  });

  protected errorsFor(field: string): string[] {
    return this.serverErrors()[field] ?? [];
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.createError.set(null);
    this.serverErrors.set({});
    await submit(this.form, async () => {
      if (this.created() !== null && !(await this.confirmReplace())) {
        return undefined;
      }
      try {
        const user = await firstValueFrom(
          this.service.createUser(this.clientId, { ...this.value() }),
        );
        this.created.set(user);
        this.copied.set(false);
        this.form().reset({ ...EMPTY_VALUE });
        this.users.reload();
      } catch (error) {
        this.showCreateError(error);
      }
      return undefined;
    });
  }

  protected async copyPassword(password: string): Promise<void> {
    await navigator.clipboard.writeText(password);
    this.copied.set(true);
  }

  protected dismissCreated(): void {
    this.created.set(null);
  }

  /** The temporary password cannot be shown again: leaving before sharing it must be on purpose. */
  canLeave(): boolean | Promise<boolean> {
    if (this.created() === null) {
      return true;
    }
    this.answerLeave?.(false);
    this.leaving.set(true);
    return new Promise((resolve) => (this.answerLeave = resolve));
  }

  protected resolveLeave(leave: boolean): void {
    this.leaving.set(false);
    this.answerLeave?.(leave);
    this.answerLeave = null;
  }

  protected resolveReplace(replace: boolean): void {
    this.replacing.set(false);
    this.answerReplace?.(replace);
    this.answerReplace = null;
  }

  /** A new user replaces the password on screen, so losing it must be on purpose. */
  private confirmReplace(): Promise<boolean> {
    this.replacing.set(true);
    return new Promise((resolve) => (this.answerReplace = resolve));
  }

  protected onBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.created() !== null) {
      event.preventDefault();
    }
  }

  protected onAction(event: TableActionEvent<CompanyUser>): void {
    if (event.actionId === 'remove') {
      this.removeError.set(null);
      this.toRemove.set(event.row);
    }
  }

  protected confirmRemove(): void {
    const user = this.toRemove();
    if (user === null) {
      return;
    }
    this.removing.set(true);
    this.service.removeUser(this.clientId, user.id).subscribe({
      next: () => {
        this.removing.set(false);
        this.toRemove.set(null);
        this.users.reload();
      },
      error: (error: unknown) => {
        this.removing.set(false);
        this.toRemove.set(null);
        this.removeError.set(problemDetail(error) ?? REMOVE_ERROR);
      },
    });
  }

  private showCreateError(error: unknown): void {
    if (!(error instanceof HttpErrorResponse)) {
      this.createError.set(CREATE_ERROR);
      return;
    }
    const problem = (error.error ?? {}) as ApiValidationProblem;
    const fieldErrors = error.status === 400 ? (problem.errors ?? {}) : {};
    const visible = Object.keys(EMPTY_VALUE);
    this.serverErrors.set(
      Object.fromEntries(Object.entries(fieldErrors).filter(([key]) => visible.includes(key))),
    );
    const hasFieldErrors = Object.keys(this.serverErrors()).length > 0;
    this.createError.set(problem.detail ?? (hasFieldErrors ? null : CREATE_ERROR));
  }
}

function problemDetail(error: unknown): string | null {
  if (!(error instanceof HttpErrorResponse)) {
    return null;
  }
  return ((error.error ?? {}) as ApiValidationProblem).detail ?? null;
}
