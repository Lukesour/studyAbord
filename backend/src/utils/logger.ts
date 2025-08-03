import fs from 'fs';
import path from 'path';

export enum LogLevel {
  ERROR = 0,
  WARN = 1,
  INFO = 2,
  DEBUG = 3
}

export interface LogEntry {
  timestamp: string;
  level: string;
  message: string;
  data?: any;
  source?: string;
}

export class Logger {
  private logLevel: LogLevel;
  private logDir: string;
  private logFile: string;

  constructor(logLevel: LogLevel = LogLevel.INFO, logDir: string = 'logs') {
    this.logLevel = logLevel;
    this.logDir = path.join(process.cwd(), logDir);
    this.logFile = path.join(this.logDir, `scraper-${new Date().toISOString().split('T')[0]}.log`);
    
    // 确保日志目录存在
    this.ensureLogDir();
  }

  private ensureLogDir(): void {
    if (!fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true });
    }
  }

  private formatMessage(level: string, message: string, data?: any, source?: string): string {
    const timestamp = new Date().toISOString();
    const sourceStr = source ? ` [${source}]` : '';
    const dataStr = data ? ` | Data: ${JSON.stringify(data)}` : '';
    return `${timestamp} [${level}]${sourceStr} ${message}${dataStr}`;
  }

  private writeToFile(logEntry: LogEntry): void {
    try {
      const logLine = this.formatMessage(logEntry.level, logEntry.message, logEntry.data, logEntry.source);
      fs.appendFileSync(this.logFile, logLine + '\n');
    } catch (error) {
      console.error('Failed to write to log file:', error);
    }
  }

  private log(level: LogLevel, levelName: string, message: string, data?: any, source?: string): void {
    if (level <= this.logLevel) {
      const logEntry: LogEntry = {
        timestamp: new Date().toISOString(),
        level: levelName,
        message,
        data,
        source
      };

      // 输出到控制台
      const consoleMessage = this.formatMessage(levelName, message, data, source);
      switch (level) {
        case LogLevel.ERROR:
          console.error(consoleMessage);
          break;
        case LogLevel.WARN:
          console.warn(consoleMessage);
          break;
        case LogLevel.INFO:
          console.info(consoleMessage);
          break;
        case LogLevel.DEBUG:
          console.debug(consoleMessage);
          break;
      }

      // 写入文件
      this.writeToFile(logEntry);
    }
  }

  error(message: string, data?: any, source?: string): void {
    this.log(LogLevel.ERROR, 'ERROR', message, data, source);
  }

  warn(message: string, data?: any, source?: string): void {
    this.log(LogLevel.WARN, 'WARN', message, data, source);
  }

  info(message: string, data?: any, source?: string): void {
    this.log(LogLevel.INFO, 'INFO', message, data, source);
  }

  debug(message: string, data?: any, source?: string): void {
    this.log(LogLevel.DEBUG, 'DEBUG', message, data, source);
  }

  // 专门用于爬虫的日志方法
  scrapingStart(url: string): void {
    this.info(`开始爬取: ${url}`, undefined, 'SCRAPER');
  }

  scrapingSuccess(url: string, duration: number): void {
    this.info(`爬取成功: ${url}`, { duration: `${duration}ms` }, 'SCRAPER');
  }

  scrapingError(url: string, error: any): void {
    this.error(`爬取失败: ${url}`, { error: error.message || error }, 'SCRAPER');
  }

  scrapingProgress(current: number, total: number, currentItem?: string): void {
    this.info(`爬取进度: ${current}/${total}`, { currentItem }, 'SCRAPER');
  }

  dataExtracted(type: string, count: number): void {
    this.info(`数据提取完成: ${type}`, { count }, 'SCRAPER');
  }

  dataSaved(type: string, count: number): void {
    this.info(`数据保存完成: ${type}`, { count }, 'DATABASE');
  }

  retryAttempt(url: string, attempt: number, maxRetries: number): void {
    this.warn(`重试爬取: ${url}`, { attempt, maxRetries }, 'SCRAPER');
  }
}

// 创建全局日志实例
export const logger = new Logger(
  process.env.NODE_ENV === 'development' ? LogLevel.DEBUG : LogLevel.INFO
);