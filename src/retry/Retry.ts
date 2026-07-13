import { delay } from '../utils/delay';
import { Logger } from '../logger/Logger';

export interface RetryOptions {
  maxRetries: number;
  backoffBaseMs: number;
}

export async function retry<T>(
  fn: () => Promise<T>,
  options: RetryOptions,
  logger: Logger
): Promise<T> {
  let lastError: Error | undefined;

  for (let attempt = 1; attempt <= options.maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      const message = lastError.message || 'Unknown error';

      logger.warn(
        `Attempt ${attempt}/${options.maxRetries} failed: ${message}`
      );

      if (attempt < options.maxRetries) {
        const waitMs = options.backoffBaseMs * Math.pow(2, attempt - 1);
        logger.info(`Retrying in ${waitMs / 1000}s...`);
        await delay(waitMs);
      }
    }
  }

  throw lastError;
}
