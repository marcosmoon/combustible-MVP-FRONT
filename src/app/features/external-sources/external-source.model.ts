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

export interface ExternalSource {
  code: string;
  name: string;
  canDownload: boolean;
  canUpload: boolean;
  lastRun: SyncRun | null;
}
