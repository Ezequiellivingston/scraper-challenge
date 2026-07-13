export interface SearchFilters {
  nroExpediente?: string;
  administrado?: string;
  unidadFiscalizable?: string;
  sector?: string;
  nroResolucionApelacion?: string;
}

export interface DownloadParams {
  rowIndex: number;
  paramUuid: string;
}

export interface Document {
  id: string;
  title?: string;
  date?: string;
  category?: string;
  court?: string;
  detailUrl?: string;
  pdfUrl?: string;
  expediente?: string;
  administrado?: string;
  unidadFiscalizable?: string;
  sector?: string;
  resolucionApelacion?: string;
  downloadParams?: DownloadParams;
}

export interface FailedDocument {
  id: string;
  reason: string;
}
