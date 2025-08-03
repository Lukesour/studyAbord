import puppeteer, { Browser, Page } from 'puppeteer';
import { 
  CaseBasicInfo, 
  CaseDetailInfo, 
  CaseScrapingConfig, 
  CaseScrapingResult, 
  CaseScrapingProgress 
} from '../types/case-scraper';
import { BatchCaseDataService, BatchProcessingResult } from '../services/batchCaseDataService';
import { logger } from './logger';

export interface BatchScrapingConfig extends CaseScrapingConfig {
  batchSize: number;
  saveToDatabase: boolean;
  maxTotalCases?: number; // 可选的总案例数限制，用于测试
}

export interface BatchScrapingProgress extends CaseScrapingProgress {
  currentBatch: number;
  totalBatches: number;
  casesInCurrentBatch: number;
  lastBatchResult?: BatchProcessingResult;
}

export class BatchCaseScraper {
  private browser: Browser | null = null;
  private config: BatchScrapingConfig;
  private progress: BatchScrapingProgress;
  private shouldStop: boolean = false;
  private dataService?: BatchCaseDataService;

  constructor(config?: Partial<BatchScrapingConfig>) {
    this.config = {
      baseUrl: 'https://m.compassedu.hk/offer/0/1',
      maxRetries: 3,
      delayBetweenRequests: 3000,
      scrollDelay: 4000,
      pageTimeout: 120000,
      headless: false,
      enableResourceBlocking: false,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_7_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.1.2 Mobile/15E148 Safari/604.1',
      maxScrollAttempts: 500,
      batchSize: 20,
      saveToDatabase: true,
      // 移除maxCasesToScrape限制，实现持续爬取
      ...config
    };

    this.progress = {
      totalCases: 0,
      scrapedCases: 0,
      status: 'initializing',
      errors: [],
      startTime: new Date(),
      currentBatch: 0,
      totalBatches: 0,
      casesInCurrentBatch: 0
    };

    if (this.config.saveToDatabase) {
      this.dataService = new BatchCaseDataService(this.config.batchSize);
    }
  }

  /**
   * 开始批量爬取所有案例
   */
  async scrapeAllCasesInBatches(): Promise<CaseScrapingResult> {
    const startTime = Date.now();
    const result: CaseScrapingResult = {
      success: false,
      totalScraped: 0,
      failedUrls: [],
      data: [],
      duration: 0
    };

    try {
      logger.info('开始批量案例爬取任务', { 
        batchSize: this.config.batchSize,
        saveToDatabase: this.config.saveToDatabase 
      }, 'BATCH_CASE_SCRAPER');

      // 初始化浏览器
      await this.initBrowser();
      const page = await this.createPage();

      // 初始化数据库任务（如果需要）
      if (this.dataService) {
        await this.dataService.initializeBatchTask(this.config);
      }

      // 导航到案例列表页面
      await this.navigateWithRetry(page, this.config.baseUrl);
      await this.waitForPageLoad(page);

      // 实现增量爬取：先爬取当前案例，保存后再加载更多
      this.progress.status = 'scraping_details';
      
      let totalProcessedCases = 0;
      let batchNumber = 0;
      let consecutiveEmptyBatches = 0;
      const maxEmptyBatches = 3; // 连续3次没有新案例就停止

      while (!this.shouldStop) {
        batchNumber++;
        this.progress.currentBatch = batchNumber;

        logger.info(`开始处理第 ${batchNumber} 批案例`, undefined, 'BATCH_CASE_SCRAPER');

        // 提取当前页面可见的案例
        const currentCases = await this.extractCasesList(page);
        
        if (currentCases.length === 0) {
          logger.warn('未能提取到任何案例信息，可能已到达页面末尾', undefined, 'BATCH_CASE_SCRAPER');
          break;
        }

        // 过滤掉已经处理过的案例（通过URL去重）
        const processedUrls = new Set(result.data!.map(c => c.detailUrl));
        const newCases = currentCases.filter(c => !processedUrls.has(c.detailUrl));

        if (newCases.length === 0) {
          consecutiveEmptyBatches++;
          logger.info(`第 ${batchNumber} 批没有新案例 (连续${consecutiveEmptyBatches}次)`, undefined, 'BATCH_CASE_SCRAPER');
          
          if (consecutiveEmptyBatches >= maxEmptyBatches) {
            logger.info('连续多次没有新案例，停止爬取', undefined, 'BATCH_CASE_SCRAPER');
            break;
          }
        } else {
          consecutiveEmptyBatches = 0;
        }

        // 取前N个新案例进行处理（N = batchSize）
        const batchCases = newCases.slice(0, this.config.batchSize);
        
        if (batchCases.length === 0) {
          // 尝试加载更多案例
          logger.info('当前批次无新案例，尝试加载更多...', undefined, 'BATCH_CASE_SCRAPER');
          const loadedMore = await this.loadMoreCases(page);
          if (!loadedMore) {
            logger.info('无法加载更多案例，爬取完成', undefined, 'BATCH_CASE_SCRAPER');
            break;
          }
          continue;
        }

        this.progress.casesInCurrentBatch = batchCases.length;
        this.progress.totalCases = totalProcessedCases + batchCases.length; // 动态更新总数

        logger.info(`第 ${batchNumber} 批找到 ${batchCases.length} 个新案例`, undefined, 'BATCH_CASE_SCRAPER');

        // 处理当前批次的案例
        const batchResult = await this.processBatch(page, batchCases);
        
        // 保存到数据库（如果启用）
        if (this.dataService && batchResult.detailedCases.length > 0) {
          try {
            const saveResult = await this.dataService.saveCasesBatch(batchResult.detailedCases);
            this.progress.lastBatchResult = saveResult;
            
            logger.info(`第 ${batchNumber} 批数据保存完成`, {
              成功: saveResult.successCount,
              失败: saveResult.failureCount,
              耗时: `${saveResult.processingTime}ms`
            }, 'BATCH_CASE_SCRAPER');
          } catch (saveError) {
            logger.error(`第 ${batchNumber} 批数据保存失败`, { error: saveError }, 'BATCH_CASE_SCRAPER');
            // 保存失败不中断整个流程，继续下一批
          }
        }

        // 更新总体进度
        result.totalScraped += batchResult.successCount;
        result.failedUrls.push(...batchResult.failedUrls);
        result.data!.push(...batchResult.detailedCases);
        this.progress.scrapedCases += batchResult.successCount;
        totalProcessedCases += batchResult.successCount;

        // 检查是否达到测试限制
        if (this.config.maxTotalCases && totalProcessedCases >= this.config.maxTotalCases) {
          logger.info(`已达到测试限制 ${this.config.maxTotalCases} 个案例，停止爬取`, undefined, 'BATCH_CASE_SCRAPER');
          break;
        }

        // 批次完成后，尝试加载更多案例
        logger.info(`第 ${batchNumber} 批处理完成，尝试加载更多案例...`, undefined, 'BATCH_CASE_SCRAPER');
        const loadedMore = await this.loadMoreCases(page);
        
        if (!loadedMore) {
          logger.info('无法加载更多案例，爬取完成', undefined, 'BATCH_CASE_SCRAPER');
          break;
        }

        // 批次间延迟
        logger.info(`批次间休息 ${this.config.delayBetweenRequests}ms...`, undefined, 'BATCH_CASE_SCRAPER');
        await new Promise(resolve => setTimeout(resolve, this.config.delayBetweenRequests));
      }

      this.progress.totalBatches = batchNumber;

      // 完成数据库任务
      if (this.dataService) {
        await this.dataService.finalizeBatchTask();
      }

      result.success = true;
      this.progress.status = 'completed';
      
      logger.info('批量爬取任务完成!', {
        总批次: this.progress.totalBatches,
        成功案例: result.totalScraped,
        失败案例: result.failedUrls.length,
        总耗时: `${Math.round((Date.now() - startTime) / 1000)}秒`
      }, 'BATCH_CASE_SCRAPER');

      // 生成统计信息
      result.statistics = this.generateStatistics(result.data!);

    } catch (error) {
      result.error = error instanceof Error ? error.message : String(error);
      this.progress.status = 'error';
      this.progress.errors.push(result.error);
      logger.error('批量爬取过程中出现严重错误', { error }, 'BATCH_CASE_SCRAPER');
    } finally {
      // 关闭浏览器
      if (this.browser) {
        try {
          await this.browser.close();
          logger.info('浏览器已关闭', undefined, 'BATCH_CASE_SCRAPER');
        } catch (closeError) {
          logger.warn('关闭浏览器时出现错误', { error: closeError }, 'BATCH_CASE_SCRAPER');
        }
      }
      
      result.duration = Date.now() - startTime;
    }

    return result;
  }

  /**
   * 处理一个批次的案例
   */
  private async processBatch(page: Page, batchCases: CaseBasicInfo[]): Promise<{
    successCount: number;
    failureCount: number;
    detailedCases: CaseDetailInfo[];
    failedUrls: string[];
  }> {
    const result = {
      successCount: 0,
      failureCount: 0,
      detailedCases: [] as CaseDetailInfo[],
      failedUrls: [] as string[]
    };

    for (let i = 0; i < batchCases.length && !this.shouldStop; i++) {
      const caseInfo = batchCases[i];
      this.progress.currentCase = caseInfo.title;
      
      try {
        logger.debug(`[批次 ${this.progress.currentBatch}] [${i + 1}/${batchCases.length}] 正在处理: ${caseInfo.title}`, undefined, 'BATCH_CASE_SCRAPER');
        
        const detailInfo = await this.extractCaseDetails(page, caseInfo);
        result.detailedCases.push(detailInfo);
        result.successCount++;

        // 案例间延迟
        await new Promise(resolve => setTimeout(resolve, this.config.delayBetweenRequests));
        
      } catch (error) {
        logger.error(`处理案例失败: ${caseInfo.title}`, { error }, 'BATCH_CASE_SCRAPER');
        result.failedUrls.push(caseInfo.detailUrl);
        result.failureCount++;
        this.progress.errors.push(`${caseInfo.title}: ${error}`);
        
        // 继续处理下一个案例
        continue;
      }
    }

    return result;
  }

  /**
   * 初始化浏览器
   */
  private async initBrowser(): Promise<void> {
    try {
      logger.info('开始初始化浏览器', { headless: this.config.headless }, 'BATCH_CASE_SCRAPER');
      
      this.browser = await puppeteer.launch({
        headless: this.config.headless,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--disable-gpu',
          '--disable-web-security',
          '--disable-features=VizDisplayCompositor',
          '--user-agent=' + this.config.userAgent
        ],
        defaultViewport: {
          width: 375,
          height: 812,
          isMobile: true,
          hasTouch: true
        }
      });
      
      logger.info('浏览器初始化成功', undefined, 'BATCH_CASE_SCRAPER');
    } catch (error) {
      logger.error('浏览器初始化失败', { error }, 'BATCH_CASE_SCRAPER');
      throw new Error(`浏览器初始化失败: ${error}`);
    }
  }

  /**
   * 创建新页面并设置基本配置
   */
  private async createPage(): Promise<Page> {
    if (!this.browser) {
      throw new Error('浏览器未初始化');
    }

    const page = await this.browser.newPage();
    
    // 设置用户代理
    await page.setUserAgent(this.config.userAgent!);
    
    // 设置超时
    page.setDefaultTimeout(this.config.pageTimeout);
    
    // 根据配置决定是否启用资源拦截
    if (this.config.enableResourceBlocking) {
      await page.setRequestInterception(true);
      page.on('request', (req) => {
        const resourceType = req.resourceType();
        const url = req.url();
        
        // 只加载必要的资源
        if (['document', 'xhr', 'fetch', 'script'].includes(resourceType)) {
          req.continue();
        } else {
          req.abort();
        }
      });
    }
    
    return page;
  }

  /**
   * 导航到指定URL，带重试机制
   */
  private async navigateWithRetry(page: Page, url: string, retries: number = 3): Promise<void> {
    for (let i = 0; i < retries; i++) {
      try {
        logger.debug(`导航到: ${url} (尝试 ${i + 1}/${retries})`, undefined, 'BATCH_CASE_SCRAPER');
        await page.goto(url, { 
          waitUntil: 'networkidle2',
          timeout: this.config.pageTimeout 
        });
        return;
      } catch (error) {
        if (i === retries - 1) {
          throw new Error(`导航失败，已重试 ${retries} 次: ${error}`);
        }
        logger.warn(`导航失败，准备重试: ${error}`, undefined, 'BATCH_CASE_SCRAPER');
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }
  }

  /**
   * 等待页面加载完成
   */
  private async waitForPageLoad(page: Page): Promise<void> {
    try {
      // 等待页面基本元素加载
      await page.waitForSelector('body', { timeout: 10000 });
      
      // 等待网络空闲
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      logger.debug('页面加载完成', undefined, 'BATCH_CASE_SCRAPER');
    } catch (error) {
      logger.warn('等待页面加载时出现警告', { error }, 'BATCH_CASE_SCRAPER');
      // 不抛出错误，继续执行
    }
  }

  /**
   * 加载更多案例（增量加载）
   */
  private async loadMoreCases(page: Page): Promise<boolean> {
    logger.info('尝试加载更多案例...', undefined, 'BATCH_CASE_SCRAPER');
    
    // 记录加载前的案例数量
    const beforeCount = await this.getCurrentCaseCount(page);
    
    // 执行滚动和加载操作
    await this.performScrollAndLoad(page);
    
    // 尝试点击加载更多按钮
    const buttonClicked = await this.detectAndClickLoadMore(page);
    if (buttonClicked) {
      logger.info('点击了加载更多按钮，等待加载...', undefined, 'BATCH_CASE_SCRAPER');
      await new Promise(resolve => setTimeout(resolve, 3000));
    }
    
    // 检查是否有新案例加载
    const afterCount = await this.getCurrentCaseCount(page);
    const newCasesLoaded = afterCount > beforeCount;
    
    if (newCasesLoaded) {
      logger.info(`成功加载了 ${afterCount - beforeCount} 个新案例`, undefined, 'BATCH_CASE_SCRAPER');
    } else {
      logger.info('没有加载到新案例', undefined, 'BATCH_CASE_SCRAPER');
    }
    
    return newCasesLoaded;
  }

  /**
   * 滚动加载所有案例（移除最大案例数限制）
   */
  private async scrollToLoadAllCases(page: Page): Promise<void> {
    logger.info('开始滚动加载所有案例...', undefined, 'BATCH_CASE_SCRAPER');
    
    let scrollCount = 0;
    let previousCaseCount = 0;
    let noChangeCount = 0;
    let stableCount = 0;
    const maxNoChangeAttempts = 10; // 连续10次无变化后停止
    const maxStableAttempts = 5;    // 连续5次稳定后停止

    while (scrollCount < (this.config.maxScrollAttempts || 500) && !this.shouldStop) {
      scrollCount++;
      
      if (scrollCount % 10 === 0) {
        logger.info(`滚动进度: ${scrollCount}/${this.config.maxScrollAttempts}`, undefined, 'BATCH_CASE_SCRAPER');
      }

      // 如果连续多次无变化，可能已经加载完所有案例
      if (noChangeCount >= maxNoChangeAttempts) {
        logger.info(`连续 ${maxNoChangeAttempts} 次无新案例加载，可能已加载完所有案例`, undefined, 'BATCH_CASE_SCRAPER');
        break;
      }

      // 如果案例数量稳定，再尝试几次确认
      if (stableCount >= maxStableAttempts) {
        logger.info(`案例数量已稳定 ${maxStableAttempts} 次，确认加载完成`, undefined, 'BATCH_CASE_SCRAPER');
        break;
      }

      // 执行滚动和加载操作
      await this.performScrollAndLoad(page);

      // 检查案例数量变化
      const currentCaseCount = await this.getCurrentCaseCount(page);
      
      if (currentCaseCount > previousCaseCount) {
        const newCases = currentCaseCount - previousCaseCount;
        logger.info(`✅ 成功加载 ${newCases} 个新案例! 总计: ${currentCaseCount}`, undefined, 'BATCH_CASE_SCRAPER');
        previousCaseCount = currentCaseCount;
        noChangeCount = 0;
        stableCount = 0;
      } else {
        noChangeCount++;
        stableCount++;
        logger.debug(`❌ 无新案例加载 (连续${noChangeCount}次)`, undefined, 'BATCH_CASE_SCRAPER');
      }

      // 尝试点击可能的"加载更多"按钮
      const buttonClicked = await this.detectAndClickLoadMore(page);
      if (buttonClicked) {
        logger.info('点击了加载更多按钮，等待加载...', undefined, 'BATCH_CASE_SCRAPER');
        await new Promise(resolve => setTimeout(resolve, 3000));
        noChangeCount = 0;
        stableCount = 0;
      }
    }

    const finalCount = await this.getCurrentCaseCount(page);
    logger.info(`🎯 滚动加载完成! 最终案例数量: ${finalCount}, 总共尝试: ${scrollCount} 次`, undefined, 'BATCH_CASE_SCRAPER');
  }

  /**
   * 执行滚动和加载操作
   */
  private async performScrollAndLoad(page: Page): Promise<void> {
    // 1. 滚动到页面底部
    await page.evaluate(() => {
      window.scrollTo({
        top: document.body.scrollHeight,
        behavior: 'smooth'
      });
    });
    
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // 2. 尝试调用可能的加载函数
    await page.evaluate(() => {
      try {
        const possibleFunctions = [
          'loadMore', 'getMore', 'nextPage', 'loadNext', 'fetchMore',
          'loadMoreOffers', 'loadMoreCases', 'getMoreData'
        ];
        
        for (const funcName of possibleFunctions) {
          if (typeof (window as any)[funcName] === 'function') {
            (window as any)[funcName]();
            break;
          }
        }
        
        // 尝试触发jQuery事件（如果网站使用jQuery）
        if (typeof (window as any).$ !== 'undefined') {
          (window as any).$(window).trigger('scroll');
          (window as any).$(document).trigger('scroll');
        }
      } catch (error) {
        // 忽略错误
      }
    });

    // 3. 触发各种可能的事件
    await page.evaluate(() => {
      const events = ['scroll', 'resize', 'touchstart', 'touchend', 'touchmove'];
      events.forEach(eventType => {
        window.dispatchEvent(new Event(eventType, { bubbles: true }));
        document.dispatchEvent(new Event(eventType, { bubbles: true }));
      });
    });

    // 等待内容加载
    await new Promise(resolve => setTimeout(resolve, this.config.scrollDelay));
  }

  /**
   * 获取当前案例数量
   */
  private async getCurrentCaseCount(page: Page): Promise<number> {
    return await page.evaluate(() => {
      const selectors = [
        'a[href*="/newst/"]',     // CompassEdu案例详情页链接 (最准确)
        '.offer-item a',          // offer项目中的链接
        '[class*="case"] a',      // 包含case类名的链接
        '[class*="offer"] a',     // 包含offer类名的链接
        'a[href*="offer"]'        // 包含offer的链接
      ];
      
      let maxCount = 0;
      for (const selector of selectors) {
        const count = document.querySelectorAll(selector).length;
        maxCount = Math.max(maxCount, count);
      }
      return maxCount;
    });
  }

  /**
   * 检测和点击加载更多按钮
   */
  private async detectAndClickLoadMore(page: Page): Promise<boolean> {
    const loadMoreSelectors = [
      'button:contains("加载更多")',
      'button:contains("更多")',
      'a:contains("加载更多")',
      '.load-more',
      '.loadmore',
      '.more-btn',
      '[class*="load-more"]',
      '[class*="loadmore"]'
    ];

    for (const selector of loadMoreSelectors) {
      try {
        const element = await page.$(selector);
        if (element) {
          const isVisible = await element.isIntersectingViewport();
          if (isVisible) {
            await element.click();
            return true;
          }
        }
      } catch (error) {
        // 继续尝试下一个选择器
      }
    }
    return false;
  }

  // 复用现有的方法
  private async extractCasesList(page: Page): Promise<CaseBasicInfo[]> {
    // 这里复用原有CaseScraper的extractCasesList方法逻辑
    // 为了简化，我将直接复制核心逻辑
    try {
      const cases = await page.evaluate(() => {
        const casesData: any[] = [];
        
        // 查找案例链接
        const caseLinks = document.querySelectorAll('a[href*="/newst/"]');
        
        caseLinks.forEach((link, index) => {
          try {
            const href = link.getAttribute('href');
            if (!href) return;
            
            const detailUrl = href.startsWith('http') ? href : `https://m.compassedu.hk${href}`;
            const id = `case_${index + 1}`;
            
            // 获取案例标题和信息
            const container = link.closest('[class*="item"], [class*="case"], [class*="offer"]') || link;
            const titleEl = container.querySelector('[class*="title"], h1, h2, h3, .title') || link;
            const title = titleEl?.textContent?.trim() || `案例 ${index + 1}`;
            
            // 解析大学和专业信息
            let university = '';
            let major = '';
            
            const fullText = title.replace(/研究生offer一枚|硕士offer一枚|offer一枚/g, '').trim();
            
            if (fullText) {
              const universityPatterns = [
                /^(.*?大学)/,
                /^(.*?学院)/,
                /^(.*?理工)/,
                /^(.*?科技)/
              ];
              
              for (const pattern of universityPatterns) {
                const match = fullText.match(pattern);
                if (match) {
                  university = match[1];
                  major = fullText.replace(university, '').trim();
                  break;
                }
              }
              
              if (!university) {
                const parts = fullText.split(/[·\-：:]/);
                if (parts.length >= 2) {
                  university = parts[0].trim();
                  major = parts.slice(1).join('').trim();
                } else {
                  university = fullText.trim();
                }
              }
            }

            // 提取学生背景信息
            let studentBackground = '';
            const backgroundSelectors = [
              '[class*="background"]',
              '[class*="student"]',
              '[class*="info"]'
            ];
            
            for (const selector of backgroundSelectors) {
              const bgEl = container.querySelector(selector);
              if (bgEl && bgEl.textContent?.trim()) {
                studentBackground = bgEl.textContent.trim();
                break;
              }
            }

            if (title && detailUrl) {
              casesData.push({
                id,
                title,
                detailUrl,
                university: university || '未知大学',
                major: major || '未知专业',
                studentBackground: studentBackground || '',
                admissionResult: 'offer',
                admissionYear: ''
              });
            }
          } catch (error) {
            console.error('提取案例信息时出错:', error);
          }
        });

        return casesData;
      });

      logger.info(`成功提取 ${cases.length} 个案例的基本信息`, undefined, 'BATCH_CASE_SCRAPER');
      return cases;
    } catch (error) {
      logger.error('提取案例列表失败', { error }, 'BATCH_CASE_SCRAPER');
      throw error;
    }
  }

  private async extractCaseDetails(page: Page, basicInfo: CaseBasicInfo): Promise<CaseDetailInfo> {
    try {
      // 导航到详情页
      await this.navigateWithRetry(page, basicInfo.detailUrl);
      await this.waitForPageLoad(page);

      // 提取详细信息
      const detailInfo = await page.evaluate((basic) => {
        const result: any = { ...basic };
        
        // 获取页面文本内容
        const pageText = document.body.textContent || '';
        
        // 提取学生姓名
        const nameMatch = pageText.match(/([A-Z]同学|[A-Z]\*同学|[A-Z][A-Z]同学)/);
        if (nameMatch) {
          result.studentName = nameMatch[1];
        }
        
        // 提取基本背景
        const backgroundMatch = pageText.match(/(已毕业|应届生|在读).*?GPA[：:\s]*(\d+\.?\d*)/);
        if (backgroundMatch) {
          result.basicBackground = backgroundMatch[0];
          result.gpa = parseFloat(backgroundMatch[2]);
        }
        
        // 提取主要经历
        const experiences: string[] = [];
        const experiencePatterns = [
          /([^；;。\n]*(?:实习生|工程师|助理|经理)[^；;。\n]*)/g,
          /([^；;。\n]*(?:项目|研究|论文)[^；;。\n]*)/g,
          /([^；;。\n]*(?:比赛|竞赛|获奖)[^；;。\n]*)/g
        ];
        
        experiencePatterns.forEach(pattern => {
          const matches = pageText.match(pattern);
          if (matches) {
            experiences.push(...matches.map(m => m.trim()).filter(m => m.length > 5));
          }
        });
        
        result.mainExperiences = experiences.slice(0, 10); // 限制数量
        
        return result;
      }, basicInfo);

      // 构造符合CaseDetailInfo接口的完整对象
      const fullDetailInfo: CaseDetailInfo = {
        ...basicInfo,
        ...detailInfo,
        studentName: detailInfo.studentName || '匿名学生',
        basicBackground: detailInfo.basicBackground || basicInfo.studentBackground,
        mainExperiences: detailInfo.mainExperiences || [],
        studentInfo: {
          university: detailInfo.studentUniversity || '未知院校',
          major: detailInfo.studentMajor || '未知专业',
          degree: detailInfo.degree || '已毕业',
          gpa: detailInfo.gpa || basicInfo.gpa || 0
        },
        testScores: {
          ielts: detailInfo.ielts,
          toefl: detailInfo.toefl,
          gre: detailInfo.gre,
          gmat: detailInfo.gmat
        },
        experiences: {
          workExperience: detailInfo.workExperience,
          internshipExperience: detailInfo.internshipExperience,
          researchExperience: detailInfo.researchExperience,
          extracurricularActivities: detailInfo.extracurricularActivities,
          awardsHonors: detailInfo.awardsHonors
        },
        applicationDetails: {
          applicationRound: detailInfo.applicationRound,
          personalStatementHighlights: detailInfo.personalStatementHighlights,
          recommendationLetters: detailInfo.recommendationLetters,
          applicationTimeline: detailInfo.applicationTimeline,
          interviewExperience: detailInfo.interviewExperience
        },
        additionalInfo: {
          scholarshipInfo: detailInfo.scholarshipInfo,
          visaProcess: detailInfo.visaProcess,
          preparationAdvice: detailInfo.preparationAdvice
        },
        metadata: {
          scrapedAt: new Date().toISOString(),
          sourceUrl: basicInfo.detailUrl,
          extractionMethod: 'batch_scraper_v1',
          dataQualityScore: 0.7
        }
      };

      return fullDetailInfo;
    } catch (error) {
      logger.error(`提取案例详情失败: ${basicInfo.title}`, { error }, 'BATCH_CASE_SCRAPER');
      throw error;
    }
  }

  private generateStatistics(cases: CaseDetailInfo[]): any {
    const universities = new Map<string, number>();
    const majors = new Map<string, number>();
    let offerCount = 0;

    cases.forEach(caseInfo => {
      universities.set(caseInfo.university, (universities.get(caseInfo.university) || 0) + 1);
      majors.set(caseInfo.major, (majors.get(caseInfo.major) || 0) + 1);
      if (caseInfo.admissionResult === 'offer') {
        offerCount++;
      }
    });

    return {
      universitiesFound: universities.size,
      majorsFound: majors.size,
      offerCases: offerCount,
      totalCases: cases.length
    };
  }

  /**
   * 获取爬取进度
   */
  getProgress(): BatchScrapingProgress {
    const now = new Date();
    const elapsed = this.progress.startTime ? now.getTime() - this.progress.startTime.getTime() : 0;
    const rate = this.progress.scrapedCases / (elapsed / 1000);
    const remaining = this.progress.totalCases - this.progress.scrapedCases;
    const estimatedTimeRemaining = rate > 0 ? remaining / rate : 0;

    return { 
      ...this.progress,
      estimatedTimeRemaining: Math.round(estimatedTimeRemaining)
    };
  }

  /**
   * 停止爬取
   */
  async stop(): Promise<void> {
    this.shouldStop = true;
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }
}