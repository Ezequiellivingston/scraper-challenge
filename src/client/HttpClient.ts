import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import { USER_AGENT, REQUEST_TIMEOUT_MS } from '../utils/constants';
import { Logger } from '../logger/Logger';

export class HttpClient {
  private client: AxiosInstance;
  private cookies: Map<string, string> = new Map();

  constructor(private logger: Logger) {
    this.client = axios.create({
      timeout: REQUEST_TIMEOUT_MS,
      headers: {
        'User-Agent': USER_AGENT,
        Accept:
          'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'es-PE,es;q=0.9,en;q=0.8',
      },
      maxRedirects: 5,
      validateStatus: (status) => status < 500,
    });
  }

  private getCookieHeader(): string {
    return Array.from(this.cookies.entries())
      .map(([key, value]) => `${key}=${value}`)
      .join('; ');
  }

  private updateCookies(
    headers: Record<string, string | string[] | undefined>
  ): void {
    const setCookie = headers['set-cookie'];
    if (setCookie) {
      const cookieArray = Array.isArray(setCookie)
        ? setCookie
        : [setCookie];
      for (const cookie of cookieArray) {
        const [pair] = cookie.split(';');
        const eqIdx = pair.indexOf('=');
        if (eqIdx > 0) {
          const key = pair.substring(0, eqIdx).trim();
          const value = pair.substring(eqIdx + 1).trim();
          this.cookies.set(key, value);
        }
      }
    }
  }

  private mergeHeaders(
    extra?: Record<string, string>
  ): Record<string, string> {
    const base: Record<string, string> = {};
    const cookieHeader = this.getCookieHeader();
    if (cookieHeader) {
      base['Cookie'] = cookieHeader;
    }
    return { ...base, ...extra };
  }

  async get(
    url: string,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse> {
    this.logger.info(`GET ${url}`);
    const response = await this.client.get(url, {
      ...config,
      headers: this.mergeHeaders(
        config?.headers as Record<string, string> | undefined
      ),
    });
    this.updateCookies(
      response.headers as Record<string, string | string[] | undefined>
    );
    return response;
  }

  async post(
    url: string,
    data?: string | URLSearchParams,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse> {
    this.logger.info(`POST ${url}`);
    const response = await this.client.post(url, data, {
      ...config,
      headers: this.mergeHeaders(
        config?.headers as Record<string, string> | undefined
      ),
    });
    this.updateCookies(
      response.headers as Record<string, string | string[] | undefined>
    );
    return response;
  }

  async getBinary(
    url: string,
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse<Buffer>> {
    this.logger.info(`GET (binary) ${url}`);
    const response = await this.client.get(url, {
      ...config,
      responseType: 'arraybuffer',
      timeout: 60000,
      headers: this.mergeHeaders(
        config?.headers as Record<string, string> | undefined
      ),
    });
    this.updateCookies(
      response.headers as Record<string, string | string[] | undefined>
    );
    return response as AxiosResponse<Buffer>;
  }

  setCookies(cookies: Record<string, string>): void {
    for (const [key, value] of Object.entries(cookies)) {
      this.cookies.set(key, value);
    }
  }
}
