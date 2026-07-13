import dotenv from 'dotenv';
import {
  DEFAULT_REQUEST_DELAY_MS,
  DEFAULT_MAX_RETRIES,
  DEFAULT_BACKOFF_BASE_MS,
  DEFAULT_MAX_PDFS,
} from '../utils/constants';

dotenv.config();

export const config = {
  baseUrl: process.env.BASE_URL || '',
  requestDelayMs: parseInt(
    process.env.REQUEST_DELAY_MS || String(DEFAULT_REQUEST_DELAY_MS),
    10
  ),
  maxRetries: parseInt(
    process.env.MAX_RETRIES || String(DEFAULT_MAX_RETRIES),
    10
  ),
  backoffBaseMs: parseInt(
    process.env.BACKOFF_BASE_MS || String(DEFAULT_BACKOFF_BASE_MS),
    10
  ),
  downloadPdfs: process.env.DOWNLOAD_PDFS === 'true',
  maxPdfs: parseInt(process.env.MAX_PDFS || String(DEFAULT_MAX_PDFS), 10),
};
