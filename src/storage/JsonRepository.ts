import fs from 'fs';
import path from 'path';
import { Document, FailedDocument } from '../models/Document';
import { DATA_DIR, DOCUMENTS_FILE, FAILED_FILE } from '../utils/constants';
import { Logger } from '../logger/Logger';

export class JsonRepository {
  private documentsPath: string;
  private failedPath: string;

  constructor(private logger: Logger) {
    this.documentsPath = path.join(DATA_DIR, DOCUMENTS_FILE);
    this.failedPath = path.join(DATA_DIR, FAILED_FILE);

    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  }

  saveDocuments(documents: Document[]): void {
    const existing = this.loadDocuments();
    const merged = this.mergeDocuments(existing, documents);
    fs.writeFileSync(
      this.documentsPath,
      JSON.stringify(merged, null, 2),
      'utf-8'
    );
    this.logger.info(
      `Saved ${merged.length} documents to ${DOCUMENTS_FILE}`
    );
  }

  loadDocuments(): Document[] {
    if (!fs.existsSync(this.documentsPath)) {
      return [];
    }
    try {
      const content = fs.readFileSync(this.documentsPath, 'utf-8');
      return JSON.parse(content) as Document[];
    } catch {
      return [];
    }
  }

  saveFailed(failed: FailedDocument[]): void {
    const existing = this.loadFailed();
    const merged = this.mergeFailed(existing, failed);
    fs.writeFileSync(
      this.failedPath,
      JSON.stringify(merged, null, 2),
      'utf-8'
    );
    this.logger.info(`Saved ${merged.length} failed items to ${FAILED_FILE}`);
  }

  loadFailed(): FailedDocument[] {
    if (!fs.existsSync(this.failedPath)) {
      return [];
    }
    try {
      const content = fs.readFileSync(this.failedPath, 'utf-8');
      return JSON.parse(content) as FailedDocument[];
    } catch {
      return [];
    }
  }

  private mergeDocuments(
    existing: Document[],
    incoming: Document[]
  ): Document[] {
    const map = new Map<string, Document>();
    for (const doc of existing) {
      map.set(doc.id, doc);
    }
    for (const doc of incoming) {
      map.set(doc.id, { ...map.get(doc.id), ...doc });
    }
    return Array.from(map.values());
  }

  private mergeFailed(
    existing: FailedDocument[],
    incoming: FailedDocument[]
  ): FailedDocument[] {
    const map = new Map<string, FailedDocument>();
    for (const f of existing) {
      map.set(f.id, f);
    }
    for (const f of incoming) {
      if (!map.has(f.id)) {
        map.set(f.id, f);
      }
    }
    return Array.from(map.values());
  }
}
