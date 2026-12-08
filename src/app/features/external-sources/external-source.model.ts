export type SyncStatus = 'Requested' | 'Running' | 'Succeeded' | 'NoChanges' | 'Failed';

export interface SyncRun {
  id: string;
  sourceCode: string;
  status: SyncStatus;
  requestedAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  totalRows: number;
  importedCount: number;
  notApplicableCount: number;
  discardedCount: number;
  errorMessage: string | null;
  summary: string | null;
}

export interface SyncError {
  id: string;
  fileName: string;
  rowNumber: number;
  reason: string;
  rawLine: string | null;
}

export interface PagedSyncErrors {
  items: SyncError[];
  page: number;
  pageSize: number;
  total: number;
}

export interface ExternalSource {
  code: string;
  name: string;
  canDownload: boolean;
  canUpload: boolean;
  dailyAt: string | null;
  lastRun: SyncRun | null;
  lastSuccess: SyncRun | null;
  publishedOn: string | null;
  catalogYear: number | null;
}
