export interface CatalogVersion {
  id: string;
  year: number;
  fileName: string;
  sourceUrl: string;
  importedAt: string;
  isLatestForYear: boolean;
  totalRows: number;
  importedCount: number;
  notApplicableCount: number;
  discardedCount: number;
}

export interface CatalogItem {
  id: string;
  brand: string;
  model: string;
  year: number;
  fuelTypeText: string;
  combinedKmPerLiter: number | null;
  isApplicable: boolean;
  notApplicableReason: string | null;
  versionId: string;
  versionFileName: string;
  versionImportedAt: string;
  versionSourceUrl: string;
  allowedFuelTypeIds: string[];
}

export interface PagedResponse<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export interface CatalogQuery {
  year?: number;
  versionId?: string;
  search?: string;
  applicable?: boolean;
  page: number;
  pageSize: number;
}
