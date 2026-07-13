import * as cheerio from 'cheerio';
import { Document, DownloadParams } from '../models/Document';

export interface PageInfo {
  totalPages: number;
  currentPage: number;
  totalRecords: number;
}

export interface InitialPageData {
  viewState: string;
  jsessionid: string;
}

export interface AjaxParseResult {
  html: string;
  viewState: string | null;
}

export interface TableParseResult {
  documents: Document[];
  pageInfo: PageInfo;
}

export class SearchParser {
  parseInitialPage(html: string): InitialPageData {
    const $ = cheerio.load(html);

    const viewState =
      $('input[name="javax.faces.ViewState"]').attr('value') || '';

    const formAction =
      $('#listarDetalleInfraccionRAAForm').attr('action') || '';
    const jsessionidMatch = formAction.match(/jsessionid=([^"&;]+)/);
    const jsessionid = jsessionidMatch ? jsessionidMatch[1] : '';

    return { viewState, jsessionid };
  }

  parseAjaxResponse(xml: string): AjaxParseResult {
    let html = '';
    let viewState: string | null = null;

    // Search response uses pgLista, pagination uses dt
    const pgListaMatch = xml.match(
      /<update id="listarDetalleInfraccionRAAForm:pgLista">\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*<\/update>/
    );
    const dtMatch = xml.match(
      /<update id="listarDetalleInfraccionRAAForm:dt">\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*<\/update>/
    );

    const contentMatch = pgListaMatch || dtMatch;
    if (!contentMatch) {
      throw new Error(
        'Could not find pgLista or dt update in AJAX response'
      );
    }
    html = contentMatch[1];

    const viewStateMatch = xml.match(
      /<update id="[^"]*[Vv]iew[Ss]tate[^"]*">\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*<\/update>/
    );
    if (viewStateMatch) {
      viewState = viewStateMatch[1];
    }

    return { html, viewState };
  }

  parseTable(html: string, currentPage: number = 1): TableParseResult {
    const $ = cheerio.load(html);

    const paginatorText = $('.ui-paginator-current').text().trim();
    const pageInfo = this.parsePageInfo(paginatorText, currentPage);

    const documents: Document[] = [];

    $('table tbody tr').each((_index, row) => {
      const cells = $(row).find('td');
      if (cells.length < 7) return;

      const id = $(cells[0]).text().trim();
      if (!id || id === '\u00a0') return;

      const rowIndex = $(row).attr('data-ri');

      const doc: Document = {
        id,
        expediente: $(cells[1]).text().trim(),
        administrado: $(cells[2]).text().trim(),
        unidadFiscalizable: $(cells[3]).text().trim(),
        sector: $(cells[4]).text().trim(),
        resolucionApelacion: $(cells[5]).text().trim(),
        court: 'Tribunal de Fiscalización Ambiental',
        title: $(cells[2]).text().trim(),
        category: $(cells[4]).text().trim(),
      };

      const archivoCell = $(cells[6]);
      const downloadParams = this.extractDownloadParams(
        $,
        archivoCell,
        rowIndex !== undefined ? parseInt(rowIndex, 10) : _index
      );
      if (downloadParams) {
        doc.downloadParams = downloadParams;
      }

      documents.push(doc);
    });

    return { documents, pageInfo };
  }

  private extractDownloadParams(
    $: cheerio.CheerioAPI,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    cell: any,
    rowIndex: number
  ): DownloadParams | null {
    const link = cell.find('a');
    if (!link.length) return null;

    const onclick = link.attr('onclick');
    if (!onclick) return null;

    const uuidMatch = onclick.match(/param_uuid['"]\s*:\s*['"]([^'"]+)['"]/);
    if (!uuidMatch) return null;

    return {
      rowIndex,
      paramUuid: uuidMatch[1],
    };
  }

  private parsePageInfo(text: string, currentPage: number): PageInfo {
    const match = text.match(
      /P[aá]gina\s+\d+\s+de\s+(\d+)\s+\((\d+)\s+registros?\)/i
    );

    if (!match) {
      return { currentPage, totalPages: 1, totalRecords: 0 };
    }

    return {
      currentPage,
      totalPages: parseInt(match[1], 10),
      totalRecords: parseInt(match[2], 10),
    };
  }
}
