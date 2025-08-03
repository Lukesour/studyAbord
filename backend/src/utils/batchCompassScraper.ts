import puppeteer, { Browser, Page } from 'puppeteer';
import { 
  MajorBasicInfo, 
  MajorDetailInfo, 
  ScrapingConfig, 
  ScrapingResult, 
  ScrapingProgress,
  LanguageRequirement 
} from '../types/compass';
import { logger } from './logger';
import { universityDataService } from '../services/universityDataService';

interface BatchScrapingConfig extends ScrapingConfig {
  batchSize: number;
  saveToDB: boolean;
  resumeFromBatch?: number;
}

interface BatchProgress {
  currentBatch: number;
  totalBatches: number;
  batchProgress: ScrapingProgress;
  totalProcessed: number;
  totalSaved: number;
  errors: string[];
}

export class BatchCompassScraper {
  private browser: Browser | null = null;
  private config: BatchScrapingConfig;
  private progress: BatchProgress;
  private shouldStop: boolean = false;
  private allMajors: MajorBasicInfo[] = [];

  constructor(config?: Partial<BatchScrapingConfig>) {
    this.config = {
      baseUrl: 'https://m.compassedu.hk/major/0/1',
      maxRetries: 3,
      delayBetweenRequests: 3000,
      scrollDelay: 2000,
      pageTimeout: 60000,
      headless: false,
      batchSize: 100,
      saveToDB: true,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_7_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.1.2 Mobile/15E148 Safari/604.1',
      ...config
    };

    this.progress = {
      currentBatch: config?.resumeFromBatch || 1,
      totalBatches: 0,
      batchProgress: {
        totalMajors: 0,
        scrapedMajors: 0,
        status: 'initializing',
        errors: []
      },
      totalProcessed: 0,
      totalSaved: 0,
      errors: []
    };
  }

  /**
   * 初始化浏览器
   */
  private async initBrowser(): Promise<void> {
    try {
      logger.info('开始初始化浏览器', { headless: this.config.headless }, 'BATCH_SCRAPER');
      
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
      
      logger.info('浏览器初始化成功', undefined, 'BATCH_SCRAPER');
    } catch (error) {
      logger.error('浏览器初始化失败', { error }, 'BATCH_SCRAPER');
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
    
    // 设置请求拦截，优化加载速度
    await page.setRequestInterception(true);
    page.on('request', (req) => {
      const resourceType = req.resourceType();
      const url = req.url();
      
      // 只加载必要的资源
      if (['image', 'stylesheet', 'font', 'media'].includes(resourceType)) {
        req.abort();
      } else if (url.includes('analytics') || url.includes('tracking') || url.includes('ads')) {
        req.abort();
      } else {
        req.continue();
      }
    });

    return page;
  }

  /**
   * 导航到指定URL，带重试机制
   */
  private async navigateWithRetry(page: Page, url: string, retries: number = 3): Promise<void> {
    for (let i = 0; i < retries; i++) {
      try {
        await page.goto(url, {
          waitUntil: 'networkidle2',
          timeout: this.config.pageTimeout
        });
        return;
      } catch (error) {
        console.warn(`导航失败 (${i + 1}/${retries}):`, error);
        if (i === retries - 1) throw error;
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }
  }

  /**
   * 等待页面加载完成
   */
  private async waitForPageLoad(page: Page): Promise<void> {
    try {
      // 等待DOM加载完成
      await page.waitForSelector('body', { timeout: 10000 });
      
      // 等待可能的异步内容加载
      await page.evaluate(() => {
        return new Promise((resolve) => {
          if (document.readyState === 'complete') {
            resolve(true);
          } else {
            window.addEventListener('load', () => resolve(true));
          }
        });
      });
      
    } catch (error) {
      console.warn('页面加载等待超时，继续执行:', error);
    }
  }

  /**
   * 智能滚动加载更多内容
   */
  private async intelligentScroll(page: Page, maxScrolls: number = 100): Promise<void> {
    let scrollCount = 0;
    let previousHeight = 0;
    let noChangeCount = 0;
    let previousMajorCount = 0;
    let stableCount = 0;

    console.log('开始智能滚动加载更多内容...');

    while (scrollCount < maxScrolls && noChangeCount < 5 && stableCount < 3 && !this.shouldStop) {
      // 多种滚动策略
      if (scrollCount % 3 === 0) {
        await page.evaluate(() => {
          window.scrollTo(0, document.body.scrollHeight);
        });
      } else if (scrollCount % 3 === 1) {
        await page.evaluate(() => {
          window.scrollBy(0, window.innerHeight * 0.8);
        });
      } else {
        await page.evaluate(() => {
          const scrollHeight = document.body.scrollHeight;
          window.scrollTo(0, scrollHeight);
          window.dispatchEvent(new Event('scroll'));
        });
      }

      await new Promise(resolve => setTimeout(resolve, this.config.scrollDelay));

      // 检查页面高度和专业数量变化
      const currentHeight = await page.evaluate(() => {
        return Math.max(
          document.body.scrollHeight,
          document.body.offsetHeight,
          document.documentElement.clientHeight,
          document.documentElement.scrollHeight,
          document.documentElement.offsetHeight
        );
      });
      
      const currentMajorCount = await page.evaluate(() => {
        const selectors = [
          'a[href*="/majr/"]',
          'a[href*="major"]',
          '[class*="major-item"]',
          '[class*="program-item"]'
        ];
        
        let maxCount = 0;
        for (const selector of selectors) {
          const count = document.querySelectorAll(selector).length;
          maxCount = Math.max(maxCount, count);
        }
        return maxCount;
      });
      
      console.log(`滚动第 ${scrollCount + 1} 次 - 高度: ${previousHeight} -> ${currentHeight}, 专业数: ${previousMajorCount} -> ${currentMajorCount}`);

      if (currentHeight === previousHeight && currentMajorCount === previousMajorCount) {
        noChangeCount++;
        console.log(`页面无变化 (${noChangeCount}/5)`);
      } else {
        noChangeCount = 0;
      }

      if (currentMajorCount === previousMajorCount) {
        stableCount++;
      } else {
        stableCount = 0;
      }

      previousHeight = currentHeight;
      previousMajorCount = currentMajorCount;
      scrollCount++;

      // 尝试点击加载更多按钮
      try {
        const loadMoreFound = await this.detectAndClickLoadMore(page);
        if (loadMoreFound) {
          noChangeCount = 0;
          stableCount = 0;
          await new Promise(resolve => setTimeout(resolve, 3000));
        }
      } catch (error) {
        console.warn('检测加载更多按钮时出错:', error);
      }

      // 触发懒加载事件
      await page.evaluate(() => {
        ['scroll', 'resize', 'touchstart'].forEach(eventType => {
          window.dispatchEvent(new Event(eventType, { bubbles: true }));
        });
      });

      if (scrollCount % 10 === 0) {
        console.log('等待异步内容加载...');
        await new Promise(resolve => setTimeout(resolve, 5000));
      }
    }

    console.log(`滚动完成，总共滚动 ${scrollCount} 次，最终发现 ${previousMajorCount} 个专业`);
  }

  /**
   * 检测和点击加载更多按钮
   */
  private async detectAndClickLoadMore(page: Page): Promise<boolean> {
    const loadMoreSelectors = [
      'button:contains("加载更多")',
      'button:contains("更多")',
      '.load-more',
      '[class*="load-more"]',
      'button[class*="more"]'
    ];
    
    for (const selector of loadMoreSelectors) {
      try {
        const buttonClicked = await page.evaluate((sel) => {
          if (sel.includes(':contains(')) {
            const match = sel.match(/^([^:]+):contains\("([^"]+)"\)$/);
            if (match) {
              const [, baseSelector, text] = match;
              const elements = document.querySelectorAll(baseSelector);
              for (let i = 0; i < elements.length; i++) {
                const el = elements[i];
                if (el.textContent && el.textContent.includes(text)) {
                  const rect = el.getBoundingClientRect();
                  if (rect.width > 0 && rect.height > 0) {
                    (el as HTMLElement).click();
                    return true;
                  }
                }
              }
            }
            return false;
          }
          
          const element = document.querySelector(sel);
          if (element) {
            const rect = element.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
              (element as HTMLElement).click();
              return true;
            }
          }
          return false;
        }, selector);
        
        if (buttonClicked) {
          console.log(`成功点击加载更多按钮: ${selector}`);
          return true;
        }
      } catch (error) {
        // 继续尝试下一个选择器
      }
    }
    
    return false;
  }

  /**
   * 提取所有专业列表
   */
  private async extractAllMajors(page: Page): Promise<MajorBasicInfo[]> {
    try {
      console.log('开始提取专业列表...');

      await this.waitForPageLoad(page);
      await this.intelligentScroll(page);

      const majors = await page.evaluate(() => {
        const majorsData: any[] = [];
        
        const selectors = [
          'a[href*="/majr/"]',
          'a[href*="major"]',
          'a[href*="/program/"]'
        ];

        let majorElements: NodeListOf<Element> | null = null;
        let maxCount = 0;
        let bestSelector = '';
        
        for (const selector of selectors) {
          const elements = document.querySelectorAll(selector);
          if (elements.length > maxCount) {
            maxCount = elements.length;
            majorElements = elements;
            bestSelector = selector;
          }
        }

        console.log(`最佳选择器 "${bestSelector}" 找到 ${maxCount} 个专业`);

        if (!majorElements || majorElements.length === 0) {
          console.error('未找到任何专业链接');
          return [];
        }

        majorElements.forEach((element, index) => {
          try {
            const linkElement = element as HTMLAnchorElement;
            const href = linkElement.getAttribute('href');
            if (!href) return;

            const detailUrl = href.startsWith('http') ? href : `https://m.compassedu.hk${href}`;
            const idMatch = href.match(/\/majr\/(\d+)/);
            const id = idMatch ? idMatch[1] : `major_${index}`;

            const container = linkElement.closest('[class*="item"], [class*="card"], li, .major, .program') || linkElement;

            // 提取专业标题
            let title = linkElement.textContent?.trim() || '';
            if (!title) {
              const titleSelectors = [
                '[class*="title"]', '[class*="name"]', 'h1', 'h2', 'h3', 'h4'
              ];
              
              for (const selector of titleSelectors) {
                const titleEl = container.querySelector(selector);
                if (titleEl && titleEl.textContent?.trim()) {
                  title = titleEl.textContent.trim();
                  break;
                }
              }
            }

            // 清理标题中的多余空白
            title = title.replace(/\s+/g, ' ').trim();

            // 提取大学名称
            let university = '';
            const universitySelectors = [
              '[class*="university"]', '[class*="school"]', '[class*="college"]'
            ];
            
            for (const selector of universitySelectors) {
              const uniEl = container.querySelector(selector);
              if (uniEl?.textContent?.trim()) {
                university = uniEl.textContent.trim();
                break;
              }
            }

            if (title && id) {
              majorsData.push({
                id,
                title,
                university,
                detailUrl
              });
            }
          } catch (error) {
            console.error('提取专业信息时出错:', error);
          }
        });

        return majorsData;
      });

      console.log(`成功提取 ${majors.length} 个专业`);
      return majors as MajorBasicInfo[];
      
    } catch (error) {
      console.error('提取专业列表失败:', error);
      throw error;
    }
  }

  /**
   * 提取单个专业的详细信息
   */
  private async extractMajorDetails(page: Page, basicInfo: MajorBasicInfo): Promise<MajorDetailInfo> {
    const startTime = Date.now();
    
    try {
      console.log(`开始提取专业详情: ${basicInfo.title}`);
      
      // 导航到专业详情页
      await this.navigateWithRetry(page, basicInfo.detailUrl);
      await this.waitForPageLoad(page);

      // 在页面中提取详细信息
      const detailInfo = await page.evaluate((basicInfo) => {
        const result: any = {
          ...basicInfo,
          projectInfo: {},
          applicationRequirements: {
            languageRequirements: []
          },
          curriculum: {
            coreSubjects: [],
            specializations: []
          },
          additionalInfo: {},
          metadata: {}
        };

        // 获取页面文本内容用于信息提取
        const pageText = document.body.innerText || '';
        const pageHtml = document.body.innerHTML || '';

        // 辅助函数：根据关键词查找文本
        const findTextByKeywords = (keywords: string[]): string => {
          for (const keyword of keywords) {
            const regex = new RegExp(`${keyword}[：:：\\s]*([^\\n\\r]{1,200})`, 'i');
            const match = pageText.match(regex);
            if (match && match[1]) {
              return match[1].trim();
            }
          }
          return '';
        };

        // 提取项目信息
        try {
          result.projectInfo.direction = findTextByKeywords(['专业方向', '项目方向', 'Direction']);
          result.projectInfo.category = findTextByKeywords(['专业类别', '项目类别', 'Category']);
          result.projectInfo.admissionTime = findTextByKeywords(['入学时间', '开学时间', 'Admission Time']);
          result.projectInfo.duration = findTextByKeywords(['项目时长', '学制', 'Duration']);
          result.projectInfo.tuition = findTextByKeywords(['学费', '费用', 'Tuition', 'Fee']);
          
          const programSizeText = findTextByKeywords(['项目规模', '招生人数', 'Program Size']);
          if (programSizeText) {
            const sizeMatch = programSizeText.match(/(\d+)/);
            result.projectInfo.programSize = sizeMatch ? parseInt(sizeMatch[1]) : null;
          }

          const gpaText = findTextByKeywords(['平均绩点', 'GPA', '平均分']);
          if (gpaText) {
            const gpaMatch = gpaText.match(/(\d+\.?\d*)/);
            result.projectInfo.averageGPA = gpaMatch ? parseFloat(gpaMatch[1]) : null;
          }
        } catch (error) {
          console.error('提取项目信息时出错:', error);
        }

        // 提取申请要求
        try {
          result.applicationRequirements.academicRequirements = findTextByKeywords([
            '学术要求', '申请要求', 'Academic Requirements'
          ]);

          // 提取语言要求
          const languageTests = ['TOEFL', 'IELTS', 'GRE', 'GMAT'];
          languageTests.forEach(test => {
            const scoreText = findTextByKeywords([test, test.toLowerCase()]);
            if (scoreText) {
              const scoreMatch = scoreText.match(/(\d+)/);
              if (scoreMatch) {
                result.applicationRequirements.languageRequirements.push({
                  type: test,
                  required: true,
                  minScore: scoreMatch[1]
                });
              }
            }
          });

          result.applicationRequirements.applicationDeadlines = findTextByKeywords([
            '申请截止时间', '截止日期', 'Deadline', 'Application Deadline'
          ]);
        } catch (error) {
          console.error('提取申请要求时出错:', error);
        }

        // 提取课程信息
        try {
          const coreText = findTextByKeywords(['核心课程', '必修课程', 'Core Courses']);
          if (coreText) {
            const courses = coreText.split(/[,，、]/).map(s => s.trim()).filter(s => s.length > 0);
            result.curriculum.coreSubjects = courses.slice(0, 10);
          }

          const specializationText = findTextByKeywords(['专业方向', '细分方向', 'Specializations']);
          if (specializationText) {
            const specs = specializationText.split(/[,，、]/).map(s => s.trim()).filter(s => s.length > 0);
            result.curriculum.specializations = specs.slice(0, 5);
          }
        } catch (error) {
          console.error('提取课程信息时出错:', error);
        }

        // 提取其他信息
        try {
          result.additionalInfo.programDescription = findTextByKeywords([
            '项目简介', '专业介绍', 'Program Description'
          ]);
          result.additionalInfo.careerProspects = findTextByKeywords([
            '就业前景', '职业发展', 'Career Prospects'
          ]);
          result.additionalInfo.applicationTips = findTextByKeywords([
            '申请建议', '申请提示', 'Application Tips'
          ]);
        } catch (error) {
          console.error('提取其他信息时出错:', error);
        }

        // 添加元数据
        result.metadata = {
          scrapedAt: new Date().toISOString(),
          sourceUrl: window.location.href,
          extractionMethod: 'batch_scraper_v1',
          pageTextLength: pageText.length,
          pageHtmlLength: pageHtml.length
        };

        return result;
      }, basicInfo);

      const duration = Date.now() - startTime;
      console.log(`专业详情提取完成: ${basicInfo.title} (耗时: ${duration}ms)`);
      
      return detailInfo as MajorDetailInfo;
      
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error(`提取专业详情失败: ${basicInfo.title} (耗时: ${duration}ms)`, error);
      throw error;
    }
  }

  /**
   * 分批处理专业详情
   */
  private async processBatch(page: Page, batch: MajorBasicInfo[], batchNumber: number): Promise<MajorDetailInfo[]> {
    console.log(`\n🔄 开始处理第 ${batchNumber} 批，共 ${batch.length} 个专业`);
    
    const batchResults: MajorDetailInfo[] = [];
    this.progress.batchProgress.totalMajors = batch.length;
    this.progress.batchProgress.scrapedMajors = 0;
    this.progress.batchProgress.status = 'scraping_details';

    for (let i = 0; i < batch.length && !this.shouldStop; i++) {
      const major = batch[i];
      this.progress.batchProgress.currentMajor = major.title;
      
      try {
        console.log(`[${i + 1}/${batch.length}] 正在处理: ${major.title}`);
        
        const detailInfo = await this.extractMajorDetails(page, major);
        batchResults.push(detailInfo);
        this.progress.batchProgress.scrapedMajors++;
        this.progress.totalProcessed++;

        // 延迟以避免被反爬虫
        await new Promise(resolve => setTimeout(resolve, this.config.delayBetweenRequests));
        
      } catch (error) {
        console.error(`处理专业失败: ${major.title}`, error);
        this.progress.batchProgress.errors.push(`${major.title}: ${error}`);
        this.progress.errors.push(`批次${batchNumber} - ${major.title}: ${error}`);
        continue;
      }
    }

    console.log(`✅ 第 ${batchNumber} 批处理完成，成功处理 ${batchResults.length} 个专业`);
    return batchResults;
  }

  /**
   * 保存批次数据到MongoDB
   */
  private async saveBatchToMongoDB(batchData: MajorDetailInfo[], batchNumber: number): Promise<void> {
    if (!this.config.saveToDB || batchData.length === 0) {
      return;
    }

    try {
      console.log(`💾 开始保存第 ${batchNumber} 批数据到MongoDB...`);
      
      const saveResult = await universityDataService.saveMajorsBatch(batchData);
      
      this.progress.totalSaved += saveResult.successCount;
      
      console.log(`✅ 第 ${batchNumber} 批数据保存完成:`);
      console.log(`   - 成功保存: ${saveResult.successCount} 个专业`);
      console.log(`   - 涉及大学: ${saveResult.universities.length} 所`);
      console.log(`   - 失败数量: ${saveResult.failedCount}`);
      
      if (saveResult.errors.length > 0) {
        console.log(`   - 错误详情:`, saveResult.errors.slice(0, 3));
      }
      
    } catch (error) {
      console.error(`保存第 ${batchNumber} 批数据失败:`, error);
      this.progress.errors.push(`保存批次${batchNumber}失败: ${error}`);
      throw error;
    }
  }

  /**
   * 主要的分批爬取方法
   */
  async scrapeInBatches(): Promise<ScrapingResult> {
    const startTime = Date.now();
    const result: ScrapingResult = {
      success: false,
      data: [],
      totalScraped: 0,
      failedUrls: [],
      duration: 0
    };

    try {
      console.log('🚀 开始分批CompassEdu专业信息爬取任务');
      console.log(`📊 配置: 批次大小=${this.config.batchSize}, 保存到DB=${this.config.saveToDB}`);
      
      // 初始化浏览器
      await this.initBrowser();
      const page = await this.createPage();

      // 如果还没有获取专业列表，先获取
      if (this.allMajors.length === 0) {
        console.log('📋 访问主页获取专业列表:', this.config.baseUrl);
        await this.navigateWithRetry(page, this.config.baseUrl);
        this.allMajors = await this.extractAllMajors(page);
      }

      if (this.allMajors.length === 0) {
        throw new Error('未能提取到任何专业信息');
      }

      // 计算批次信息
      this.progress.totalBatches = Math.ceil(this.allMajors.length / this.config.batchSize);
      const startIndex = (this.progress.currentBatch - 1) * this.config.batchSize;
      
      console.log(`📈 发现 ${this.allMajors.length} 个专业，将分 ${this.progress.totalBatches} 批处理`);
      console.log(`🔄 从第 ${this.progress.currentBatch} 批开始 (索引: ${startIndex})`);

      // 分批处理
      for (let batchNum = this.progress.currentBatch; batchNum <= this.progress.totalBatches && !this.shouldStop; batchNum++) {
        const batchStartIndex = (batchNum - 1) * this.config.batchSize;
        const batchEndIndex = Math.min(batchStartIndex + this.config.batchSize, this.allMajors.length);
        const batch = this.allMajors.slice(batchStartIndex, batchEndIndex);

        this.progress.currentBatch = batchNum;
        
        // 处理当前批次
        const batchResults = await this.processBatch(page, batch, batchNum);
        
        // 保存到MongoDB
        if (this.config.saveToDB) {
          await this.saveBatchToMongoDB(batchResults, batchNum);
        }

        // 累计结果
        result.data!.push(...batchResults);
        result.totalScraped += batchResults.length;

        // 显示进度
        console.log(`\n📊 总体进度: ${this.progress.totalProcessed}/${this.allMajors.length} (${Math.round(this.progress.totalProcessed / this.allMajors.length * 100)}%)`);
        console.log(`💾 已保存: ${this.progress.totalSaved} 个专业`);
        console.log(`❌ 错误数: ${this.progress.errors.length}`);

        // 批次间休息
        if (batchNum < this.progress.totalBatches) {
          console.log(`⏸️  批次间休息 5 秒...`);
          await new Promise(resolve => setTimeout(resolve, 5000));
        }
      }

      result.success = true;
      this.progress.batchProgress.status = 'completed';
      console.log(`\n🎉 分批爬取任务完成!`);
      console.log(`📈 总共处理: ${result.totalScraped} 个专业`);
      console.log(`💾 成功保存: ${this.progress.totalSaved} 个专业`);
      console.log(`❌ 失败数量: ${this.progress.errors.length}`);

    } catch (error) {
      result.error = error instanceof Error ? error.message : String(error);
      this.progress.batchProgress.status = 'error';
      this.progress.errors.push(result.error);
      console.error('分批爬取过程中出现严重错误:', error);
    } finally {
      // 关闭浏览器
      if (this.browser) {
        try {
          await this.browser.close();
          console.log('🔚 浏览器已关闭');
        } catch (closeError) {
          console.warn('关闭浏览器时出现错误:', closeError);
        }
      }
      
      result.duration = Date.now() - startTime;
      console.log(`⏱️  总耗时: ${Math.round(result.duration / 1000)}秒`);
    }

    return result;
  }

  /**
   * 获取当前进度
   */
  getProgress(): BatchProgress {
    return { ...this.progress };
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

  /**
   * 设置要处理的专业列表（用于断点续传）
   */
  setMajorsList(majors: MajorBasicInfo[]): void {
    this.allMajors = majors;
  }
}