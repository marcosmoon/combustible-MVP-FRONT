import { Component, input, output } from '@angular/core';
import { riskLabel, riskTone } from '../../../shared/models/risk-score';
import { DataTable } from '../../../shared/ui/data-table/data-table';
import {
  TableAction,
  TableActionEvent,
  TableColumn,
} from '../../../shared/ui/data-table/data-table.model';
import { VehicleRisk } from '../dashboard.model';

/** «Riesgo por vehículo»: score and open alerts per vehicle; the host navigates to its alerts. */
@Component({
  imports: [DataTable],
  selector: 'app-vehicle-risk-list',
  template: `
    <app-data-table
      caption="Riesgo por vehículo"
      [columns]="columns"
      [actions]="actions"
      [rows]="items()"
      [trackBy]="trackById"
      emptyText="No hay vehículos con cargas en el periodo."
      (action)="onAction($event)"
    />
  `,
})
export class VehicleRiskList {
  readonly items = input.required<readonly VehicleRisk[]>();
  readonly viewAlerts = output<string>();

  protected readonly columns: TableColumn<VehicleRisk>[] = [
    { id: 'plate', header: 'Vehículo', value: (v) => v.plate },
    { id: 'driver', header: 'Conductor', value: (v) => v.driverName },
    {
      id: 'score',
      header: 'Riesgo',
      value: (v) => riskLabel(v.score),
      format: 'badge',
      tone: (v) => riskTone(v.score),
    },
    {
      id: 'critical',
      header: 'Críticas',
      value: (v) => v.criticalCount,
      format: 'integer',
      align: 'end',
    },
    {
      id: 'medium',
      header: 'Medias',
      value: (v) => v.mediumCount,
      format: 'integer',
      align: 'end',
    },
    { id: 'low', header: 'Bajas', value: (v) => v.lowCount, format: 'integer', align: 'end' },
    { id: 'loads', header: 'Cargas', value: (v) => v.loadsCount, format: 'integer', align: 'end' },
  ];
  protected readonly actions: TableAction<VehicleRisk>[] = [
    {
      id: 'alerts',
      label: 'Ver alertas',
      ariaLabel: (v) => `Ver las alertas del vehículo ${v.plate}`,
    },
  ];
  protected readonly trackById = (risk: VehicleRisk): string => risk.vehicleId;

  protected onAction(event: TableActionEvent<VehicleRisk>): void {
    if (event.actionId === 'alerts') {
      this.viewAlerts.emit(event.row.vehicleId);
    }
  }
}
