import {
  AlertReviewReason,
  AlertReviewStatus,
  LoadCheckSeverity,
  LoadCheckValue,
  LoadControl,
} from '../fuel-loads/fuel-load.model';

/** An alert is a load check in `Alert`; an unauthorized load is a single one. The API decides the order. */
export interface AlertItem {
  checkId: string;
  loadId: string;
  loadDate: string;
  loadTime: string;
  vehicleId: string | null;
  vehiclePlate: string | null;
  driverId: string | null;
  driverName: string | null;
  control: LoadControl;
  severity: LoadCheckSeverity;
  /** Alert of a pre-authorization control run in informative mode: it did not block the load. */
  informative: boolean;
  formula: string | null;
  values: LoadCheckValue[];
  status: AlertReviewStatus;
  reviewReason: AlertReviewReason | null;
  reviewNote: string | null;
  reviewedAt: string | null;
  reviewedBy: string | null;
  unauthorized: boolean;
  /** Every control that alerted on the load; only filled for an unauthorized one. */
  reasons: LoadControl[];
  /** What happened, in plain words. */
  description: string;
}

export interface AlertQuery {
  status?: AlertReviewStatus;
  severity?: LoadCheckSeverity;
  vehicleId?: string;
  /** `YYYY-MM-DD`. */
  from?: string;
  /** `YYYY-MM-DD`. */
  to?: string;
  page: number;
  pageSize: number;
}

/** Body of `PUT /api/alerts/{checkId}/review`: a reason plus an optional comment of up to 140 characters. */
export interface ReviewAlertRequest {
  reason: AlertReviewReason;
  note: string;
}

export const MAX_REVIEW_NOTE_LENGTH = 140;
