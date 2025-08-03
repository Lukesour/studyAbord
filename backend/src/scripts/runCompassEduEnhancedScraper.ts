#!/usr/bin/env ts-node

import { CompassEduEnhancedScraper } from '../utils/compassEduEnhancedScraper';
import { initPostgresPool, initializeTables } from '../database/postgres-connection';
import { logger } from '../utils/logger';

/**
 * CompassEdu Enhanced Scraper Runner
 * 运行增强型CompassEdu案例爬虫
 * 
 * 使用方法:
 * npm run scraper:compass-enhanced              # 默认配置运行
 * npm run scraper:compass-enhanced -- --headless # 无头模式运行
 * npm run scraper:compass-enhanced -- --max-cases=500 # 限制最大案例数
 * npm run scraper:compass-enhanced -- --show-browser # 显示浏览器
 */

interface ScraperOptions {
  headless: boolean;
  maxCases: number;
  showBrowser: boolean;
  scrollDelay: number;
  maxScrollAttempts: number;
}

function parseArguments(): ScraperOptions {
  const args = process.argv.slice(2);
  const options: ScraperOptions = {
    headless: true,
    maxCases: 1000,
    showBrowser: false,
    scrollDelay: 3000,
    maxScrollAttempts: 100
  };

  args.forEach(arg => {
    if (arg === '--headless') {
      options.headless = true;
    } else if (arg === '--show-browser') {
      options.headless = false;
      options.showBrowser = true;
    } else if (arg.startsWith('--max-cases=')) {
      options.maxCases = parseInt(arg.split('=')[1]) || 1000;
    } else if (arg.startsWith('--scroll-delay=')) {
      options.scrollDelay = parseInt(arg.split('=')[1]) || 3000;
    } else if (arg.startsWith('--max-scroll-attempts=')) {
      options.maxScrollAttempts = parseInt(arg.split('=')[1]) || 100;
    }
  });

  return options;
}

async function main() {
  const options = parseArguments();
  
  logger.info('开始CompassEdu增强型案例爬虫', { options }, 'SCRAPER_RUNNER');
  
  try {
    // 初始化数据库连接
    logger.info('初始化数据库连接...', undefined, 'SCRAPER_RUNNER');
    initPostgresPool();
    await initializeTables();
    
    // 创建爬虫实例
    const scraper = new CompassEduEnhancedScraper({
      headless: options.headless,
      maxCases: options.maxCases,
      scrollDelay: options.scrollDelay,
      maxScrollAttempts: options.maxScrollAttempts,
      delayBetweenRequests: 2000,
      pageTimeout: 60000
    });
    
    // 设置进度监控
    const progressInterval = setInterval(() => {
      const progress = scraper.getProgress();
      logger.info('爬取进度', {
        status: progress.currentStatus,
        totalFound: progress.totalCasesFound,
        processed: progress.casesProcessed,
        stored: progress.casesStored,
        errors: progress.errors.length,
        duration: Date.now() - progress.startTime.getTime()
      }, 'SCRAPER_PROGRESS');
    }, 10000); // 每10秒输出一次进度
    
    // 开始爬取
    await scraper.scrapeAllCases();
    
    // 清理定时器
    clearInterval(progressInterval);
    
    // 输出最终结果
    const finalProgress = scraper.getProgress();
    logger.info('爬取完成', {
      totalFound: finalProgress.totalCasesFound,
      processed: finalProgress.casesProcessed,
      stored: finalProgress.casesStored,
      errors: finalProgress.errors.length,
      duration: Date.now() - finalProgress.startTime.getTime(),
      successRate: finalProgress.casesProcessed > 0 ? 
        (finalProgress.casesStored / finalProgress.casesProcessed * 100).toFixed(2) + '%' : '0%'
    }, 'SCRAPER_RUNNER');
    
    if (finalProgress.errors.length > 0) {
      logger.warn('爬取过程中出现的错误', { 
        errorCount: finalProgress.errors.length,
        errors: finalProgress.errors.slice(0, 10) // 只显示前10个错误
      }, 'SCRAPER_RUNNER');
    }
    
    process.exit(0);
    
  } catch (error) {
    logger.error('爬虫运行失败', { error }, 'SCRAPER_RUNNER');
    process.exit(1);
  }
}

// 处理未捕获的异常
process.on('unhandledRejection', (reason, promise) => {
  logger.error('未处理的Promise拒绝', { reason, promise }, 'SCRAPER_RUNNER');
  process.exit(1);
});

process.on('uncaughtException', (error) => {
  logger.error('未捕获的异常', { error }, 'SCRAPER_RUNNER');
  process.exit(1);
});

// 处理优雅退出
process.on('SIGINT', () => {
  logger.info('收到SIGINT信号，正在退出...', undefined, 'SCRAPER_RUNNER');
  process.exit(0);
});

process.on('SIGTERM', () => {
  logger.info('收到SIGTERM信号，正在退出...', undefined, 'SCRAPER_RUNNER');
  process.exit(0);
});

if (require.main === module) {
  main();
}