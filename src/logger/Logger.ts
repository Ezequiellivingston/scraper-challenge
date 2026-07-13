import fs from 'fs';
import { LOG_DIR } from '../utils/constants';

type LogLevel = 'INFO' | 'WARN' | 'ERROR' | 'SUCCESS';

export class Logger {
  private logFile: string;

  constructor() {
    if (!fs.existsSync(LOG_DIR)) {
      fs.mkdirSync(LOG_DIR, { recursive: true });
    }
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    this.logFile = `${LOG_DIR}/scraper_${timestamp}.log`;
  }

  private format(level: LogLevel, message: string): string {
    const timestamp = new Date().toISOString();
    return `[${timestamp}] [${level}] ${message}`;
  }

  private write(level: LogLevel, message: string): void {
    const formatted = this.format(level, message);
    console.log(formatted);
    fs.appendFileSync(this.logFile, formatted + '\n');
  }

  info(message: string): void {
    this.write('INFO', message);
  }

  warn(message: string): void {
    this.write('WARN', message);
  }

  error(message: string): void {
    this.write('ERROR', message);
  }

  success(message: string): void {
    this.write('SUCCESS', message);
  }
}
