import * as cheerio from 'cheerio';
import { Document } from '../models/Document';

export class DetailParser {
  parseDetailPage(html: string, baseDocument: Document): Document {
    const $ = cheerio.load(html);

    const title = $('h1, .titulo, .title').first().text().trim();
    const date = $('.fecha, .date').first().text().trim();

    return {
      ...baseDocument,
      title: title || baseDocument.title,
      date: date || baseDocument.date,
    };
  }
}
