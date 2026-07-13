import fs from 'fs';
import path from 'path';
import { Document, FailedDocument } from '../models/Document';
import { HttpClient } from '../client/HttpClient';
import { JsonRepository } from '../storage/JsonRepository';
import { Logger } from '../logger/Logger';
import { retry } from '../retry/Retry';
import { generatePdfFilename } from '../utils/filename';
import { PDF_DIR } from '../utils/constants';
import { config } from '../config/env';

export class PdfDownloader {
  private pdfDir: string;

  constructor(
    private httpClient: HttpClient,
    private repository: JsonRepository,
    private logger: Logger
  ) {
    this.pdfDir = PDF_DIR;
    if (!fs.existsSync(this.pdfDir)) {
      fs.mkdirSync(this.pdfDir, { recursive: true });
    }
  }

  async downloadAll(
    documents: Document[],
    viewState: string
  ): Promise<void> {
    const toDownload = documents
      .filter((doc) => doc.downloadParams)
      .slice(0, config.maxPdfs);

    this.logger.info(
      `Downloading ${toDownload.length} PDFs (max: ${config.maxPdfs})...`
    );

    const failed: FailedDocument[] = [];

    for (let i = 0; i < toDownload.length; i++) {
      const doc = toDownload[i];
      this.logger.info(
        `Downloading PDF ${i + 1}/${toDownload.length}: ${doc.id}`
      );

      try {
        await this.downloadSingle(doc, viewState);
        this.logger.success(`PDF saved: ${doc.id}`);
      } catch (error) {
        const reason = (error as Error).message;
        this.logger.error(
          `Failed to download PDF ${doc.id}: ${reason}`
        );
        failed.push({ id: doc.id, reason });
      }
    }

    if (failed.length > 0) {
      this.repository.saveFailed(failed);
      this.logger.warn(`${failed.length} PDF downloads failed`);
    }

    this.logger.success(
      `PDF download complete: ${toDownload.length - failed.length}/${toDownload.length} succeeded`
    );
  }

  private async downloadSingle(
    doc: Document,
    viewState: string
  ): Promise<void> {
    const filename = generatePdfFilename(doc.id, doc.expediente);
    const filePath = path.join(this.pdfDir, filename);

    if (fs.existsSync(filePath)) {
      this.logger.info(`PDF already exists, skipping: ${filename}`);
      return;
    }

    const params = doc.downloadParams!;

    await retry(
      async () => {
        const url = config.baseUrl;

        const postBody = new URLSearchParams();
        postBody.append(
          'listarDetalleInfraccionRAAForm',
          'listarDetalleInfraccionRAAForm'
        );
        postBody.append(
          'listarDetalleInfraccionRAAForm:txtNroexp',
          ''
        );
        postBody.append('listarDetalleInfraccionRAAForm:j_idt21', '');
        postBody.append('listarDetalleInfraccionRAAForm:j_idt25', '');
        postBody.append('listarDetalleInfraccionRAAForm:idsector', '');
        postBody.append('listarDetalleInfraccionRAAForm:j_idt34', '');
        postBody.append(
          `listarDetalleInfraccionRAAForm:dt:${params.rowIndex}:j_idt63`,
          `listarDetalleInfraccionRAAForm:dt:${params.rowIndex}:j_idt63`
        );
        postBody.append('param_uuid', params.paramUuid);
        postBody.append('javax.faces.ViewState', viewState);

        const response = await this.httpClient.post(
          url,
          postBody.toString(),
          {
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            responseType: 'arraybuffer',
            timeout: 60000,
            maxRedirects: 5,
          }
        );

        const contentType =
          (response.headers['content-type'] as string) || '';

        if (
          contentType.includes('text/html') ||
          contentType.includes('text/xml')
        ) {
          throw new Error(
            `Response is not PDF (Content-Type: ${contentType})`
          );
        }

        const data = Buffer.isBuffer(response.data)
          ? response.data
          : Buffer.from(response.data);

        if (data.length === 0) {
          throw new Error('Downloaded file is empty');
        }

        if (data[0] !== 0x25) {
          throw new Error('Response does not start with %PDF header');
        }

        fs.writeFileSync(filePath, data);
      },
      {
        maxRetries: config.maxRetries,
        backoffBaseMs: config.backoffBaseMs,
      },
      this.logger
    );
  }
}
