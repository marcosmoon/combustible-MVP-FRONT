import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { DataTable } from '../../../shared/ui/data-table/data-table';
import { TableColumn } from '../../../shared/ui/data-table/data-table.model';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { Client } from '../client.model';
import { ClientsService } from '../clients.service';

@Component({
  imports: [ApiErrorNotice, DataTable, PageHeader, RouterLink],
  selector: 'app-client-list',
  templateUrl: './client-list.html',
})
export class ClientList {
  private readonly service = inject(ClientsService);

  protected readonly clients = rxResource({ stream: () => this.service.list() });
  protected readonly failed = computed(() => this.clients.error() !== undefined);
  protected readonly columns: TableColumn<Client>[] = [
    { id: 'name', header: 'Empresa', value: (client) => client.name },
    {
      id: 'activatedAt',
      header: 'Fecha de activación',
      value: (client) => client.activatedAt,
      format: 'date',
    },
  ];
  protected readonly trackById = (client: Client): string => client.id;
}
