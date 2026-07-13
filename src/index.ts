import { config } from './config/env';
import { Logger } from './logger/Logger';
import { HttpClient } from './client/HttpClient';
import { SearchService } from './services/SearchService';
import { PdfDownloader } from './services/PdfDownloader';
import { JsonRepository } from './storage/JsonRepository';

async function main(): Promise<void> {
  const logger = new Logger();
  const startTime = Date.now();

  try {
    logger.info('Starting scraper');
    logger.info(`Target: ${config.baseUrl}`);

    if (!config.baseUrl) {
      logger.error('BASE_URL is not configured in .env');
      process.exit(1);
    }

    const httpClient = new HttpClient(logger);
    const repository = new JsonRepository(logger);

    const searchService = new SearchService(httpClient, logger);
    const documents = await searchService.scrape();

    repository.saveDocuments(documents);

    if (config.downloadPdfs && documents.length > 0) {
      const downloader = new PdfDownloader(httpClient, repository, logger);
      await downloader.downloadAll(
        documents,
        searchService.getViewState()
      );
    } else if (!config.downloadPdfs) {
      logger.info('PDF download disabled (DOWNLOAD_PDFS=false)');
    }

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    logger.success(`Finished in ${elapsed}s`);
    logger.info(
      `Summary: ${documents.length} documents scraped, PDFs ${config.downloadPdfs ? 'downloaded' : 'skipped'}`
    );
  } catch (error) {
    logger.error(`Fatal error: ${(error as Error).message}`);
    logger.error((error as Error).stack || 'No stack trace');
    process.exit(1);
  }
}

main();
