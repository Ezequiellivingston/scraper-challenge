import { HttpClient } from '../client/HttpClient';
import { SearchParser } from '../parsers/SearchParser';
import { Document, SearchFilters } from '../models/Document';
import { Logger } from '../logger/Logger';
import { delay } from '../utils/delay';
import { config } from '../config/env';

export class SearchService {
  private parser: SearchParser;
  private viewState: string = '';
  private jsessionid: string = '';

  constructor(
    private httpClient: HttpClient,
    private logger: Logger
  ) {
    this.parser = new SearchParser();
  }

  async scrape(filters: SearchFilters = {}): Promise<Document[]> {
    const allDocuments: Document[] = [];

    this.logger.info('Fetching initial page...');
    const initialResponse = await this.httpClient.get(config.baseUrl);
    const initialHtml = initialResponse.data as string;

    const { viewState, jsessionid } =
      this.parser.parseInitialPage(initialHtml);
    this.viewState = viewState;
    this.jsessionid = jsessionid;

    if (!this.viewState) {
      throw new Error('Could not extract ViewState from initial page');
    }
    if (!this.jsessionid) {
      this.logger.warn(
        'Could not extract jsessionid, proceeding without it'
      );
    }

    this.logger.success('ViewState and session obtained');

    this.logger.info('Submitting search...');
    const searchResponse = await this.postSearch(filters);
    const searchData = this.parser.parseAjaxResponse(
      searchResponse.data as string
    );
    const { documents, pageInfo } = this.parser.parseTable(
      searchData.html,
      1
    );

    if (searchData.viewState) {
      this.viewState = searchData.viewState;
    }

    this.logger.success(
      `Found ${pageInfo.totalRecords} records across ${pageInfo.totalPages} page(s)`
    );
    allDocuments.push(...documents);

    if (pageInfo.totalPages > 1) {
      for (let page = 2; page <= pageInfo.totalPages; page++) {
        await delay(config.requestDelayMs);
        this.logger.info(
          `Fetching page ${page}/${pageInfo.totalPages}...`
        );

        try {
          const pageResponse = await this.postPage(page);
          const pageData = this.parser.parseAjaxResponse(
            pageResponse.data as string
          );
          const { documents: pageDocs } = this.parser.parseTable(
            pageData.html,
            page
          );

          if (pageData.viewState) {
            this.viewState = pageData.viewState;
          }

          this.logger.success(
            `Page ${page}: ${pageDocs.length} documents`
          );
          allDocuments.push(...pageDocs);
        } catch (error) {
          this.logger.error(
            `Failed to fetch page ${page}: ${(error as Error).message}`
          );
        }
      }
    }

    this.logger.success(
      `Total documents scraped: ${allDocuments.length}`
    );
    return allDocuments;
  }

  getViewState(): string {
    return this.viewState;
  }

  private buildSearchUrl(): string {
    return this.jsessionid
      ? `${config.baseUrl};jsessionid=${this.jsessionid}`
      : config.baseUrl;
  }

  private async postSearch(filters: SearchFilters = {}) {
    const url = this.buildSearchUrl();

    const params = new URLSearchParams();
    params.append(
      'listarDetalleInfraccionRAAForm',
      'listarDetalleInfraccionRAAForm'
    );
    params.append(
      'listarDetalleInfraccionRAAForm:txtNroexp',
      filters.nroExpediente || ''
    );
    params.append(
      'listarDetalleInfraccionRAAForm:j_idt21',
      filters.administrado || ''
    );
    params.append(
      'listarDetalleInfraccionRAAForm:j_idt25',
      filters.unidadFiscalizable || ''
    );
    params.append(
      'listarDetalleInfraccionRAAForm:idsector',
      filters.sector || ''
    );
    params.append(
      'listarDetalleInfraccionRAAForm:j_idt34',
      filters.nroResolucionApelacion || ''
    );
    params.append('javax.faces.partial.ajax', 'true');
    params.append(
      'javax.faces.source',
      'listarDetalleInfraccionRAAForm:btnBuscar'
    );
    params.append('javax.faces.partial.execute', '@all');
    params.append(
      'javax.faces.partial.render',
      'listarDetalleInfraccionRAAForm:pgLista listarDetalleInfraccionRAAForm:txtNroexp'
    );
    params.append(
      'listarDetalleInfraccionRAAForm:btnBuscar',
      'listarDetalleInfraccionRAAForm:btnBuscar'
    );
    params.append('javax.faces.ViewState', this.viewState);

    return this.httpClient.post(url, params.toString(), {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Faces-Request': 'partial/ajax',
        'X-Requested-With': 'XMLHttpRequest',
      },
    });
  }

  private async postPage(page: number) {
    const url = this.buildSearchUrl();

    const params = new URLSearchParams();
    params.append('javax.faces.partial.ajax', 'true');
    params.append(
      'javax.faces.source',
      'listarDetalleInfraccionRAAForm:dt_paginator_bottom'
    );
    params.append(
      'javax.faces.partial.execute',
      'listarDetalleInfraccionRAAForm:dt_paginator_bottom'
    );
    params.append(
      'javax.faces.partial.render',
      'listarDetalleInfraccionRAAForm:dt'
    );
    params.append(
      'listarDetalleInfraccionRAAForm:dt',
      'listarDetalleInfraccionRAAForm:dt'
    );
    params.append(
      'listarDetalleInfraccionRAAForm:dt_paginator_bottom_page',
      String(page - 1)
    );
    params.append('javax.faces.ViewState', this.viewState);

    return this.httpClient.post(url, params.toString(), {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Faces-Request': 'partial/ajax',
        'X-Requested-With': 'XMLHttpRequest',
      },
    });
  }
}
