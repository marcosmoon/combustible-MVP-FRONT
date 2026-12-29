import { AlertItem } from '../alerts/alert.model';
import { FuelLoad, LoadCheck } from './fuel-load.model';

export function makeCheck(overrides: Partial<LoadCheck> = {}): LoadCheck {
  return {
    id: 'k1',
    control: 'TankCapacity',
    result: 'Passed',
    severity: null,
    reason: null,
    formula: null,
    values: [],
    reviewStatus: 'Open',
    reviewReason: null,
    reviewNote: null,
    reviewedAt: null,
    reviewedBy: null,
    reviewable: overrides.result === 'Alert',
    ...overrides,
  };
}

export function makeLoad(overrides: Partial<FuelLoad> = {}): FuelLoad {
  return {
    id: 'l1',
    cardNumber: 'T-123',
    driverId: 'd1',
    driverName: 'Ana Pérez',
    vehicleId: 'v1',
    vehiclePlate: 'ABC-123',
    fuelStationId: 's1',
    fuelStationName: 'Estación Centro',
    loadDate: '2026-12-09',
    loadTime: '14:30',
    odometer: 45230,
    routeKm: 140,
    ticketUuid: null,
    ticketAmount: null,
    hasTicket: false,
    faceMatch: true,
    gpsOnStation: true,
    odometerPhoto: true,
    amount: 1500,
    pricePerLiter: 25,
    liters: 60,
    loadLink: 'Complete',
    evaluation: 'Alert',
    authorization: 'Authorized',
    amountCap: 1427.45,
    alertCount: 1,
    checks: [],
    vehicleCorrected: false,
    releasedAt: null,
    releasedBy: null,
    releaseReason: null,
    ...overrides,
  };
}

export function makeAlert(overrides: Partial<AlertItem> = {}): AlertItem {
  return {
    checkId: 'k1',
    loadId: 'l1',
    loadDate: '2026-12-09',
    loadTime: '14:30',
    vehicleId: 'v1',
    vehiclePlate: 'ABC-123',
    driverId: 'd1',
    driverName: 'Ana Pérez',
    control: 'AmountCap',
    severity: 'Critical',
    informative: false,
    formula: 'importe ≤ tope',
    values: [],
    status: 'Open',
    reviewReason: null,
    reviewNote: null,
    reviewedAt: null,
    reviewedBy: null,
    unauthorized: false,
    reasons: [],
    description: 'El importe supera el monto tope.',
    ...overrides,
  };
}

/** Marks a dialog-based component testable in jsdom, which has no modal `<dialog>` methods. */
export function polyfillDialog(): void {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.removeAttribute('open');
  };
}
