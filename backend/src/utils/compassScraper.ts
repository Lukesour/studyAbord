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
import { EnhancedDataExtractor } from './enhancedDataExtractor';
import { DataProcessor } from './dataProcessor';

export class CompassEduScraper {
  private browser: Browser | null = null;
  private config: ScrapingConfig;
  private progress: ScrapingProgress;

  constructor(config?: Partial<ScrapingConfig>) {
    this.config = {
      baseUrl: 'https://m.compassedu.hk/major/0/1',
      maxRetries: 3,
      delayBetweenRequests: 2000,
      scrollDelay: 1000,
      pageTimeout: 30000,
      headless: false, // 设为false便于调试
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      ...config
    };

    this.progress = {
      totalMajors: 0,
      scrapedMajors: 0,
      status: 'initializing',
      errors: []
    };
  }

  /**
   * 初始化浏览器
   */
  private async initBrowser(): Promise<void> {
    try {
      logger.info('开始初始化浏览器', { headless: this.config.headless }, 'SCRAPER');
      
      this.browser = await puppeteer.launch({
        headless: this.config.headless,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--disable-gpu'
        ]
      });
      
      logger.info('浏览器初始化成功', undefined, 'SCRAPER');
    } catch (error) {
      logger.error('浏览器初始化失败', { error }, 'SCRAPER');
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
    
    // 设置视口
    await page.setViewport({ width: 1920, height: 1080 });
    
    // 设置超时
    page.setDefaultTimeout(this.config.pageTimeout);
    
    // 拦截不必要的资源以提高速度
    await page.setRequestInterception(true);
    page.on('request', (req) => {
      const resourceType = req.resourceType();
      if (['image', 'stylesheet', 'font'].includes(resourceType)) {
        req.abort();
      } else {
        req.continue();
      }
    });

    return page;
  }

  /**
   * 处理可能的登录需求
   */
  private async handleLogin(page: Page): Promise<boolean> {
    try {
      // 等待页面加载
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // 检查是否需要登录
      const loginRequired = await page.evaluate(() => {
        // 检查是否存在登录相关的元素
        const loginElements = document.querySelectorAll('[class*="login"], [id*="login"], [class*="验证码"], [class*="手机"]');
        return loginElements.length > 0;
      });

      if (loginRequired) {
        console.log('检测到需要登录，尝试跳过或处理...');
        
        // 尝试查找跳过登录的按钮或链接
        const skipButtons = await page.$$eval('a, button', elements => 
          elements.filter(el => 
            el.textContent?.includes('跳过') || 
            el.textContent?.includes('游客') ||
            el.textContent?.includes('继续浏览')
          ).map(el => el.textContent)
        );

        if (skipButtons.length > 0) {
          console.log('找到跳过登录选项，尝试点击...');
          await page.click('a:contains("跳过"), button:contains("跳过"), a:contains("游客"), button:contains("游客")');
          await new Promise(resolve => setTimeout(resolve, 2000));
        } else {
          console.log('未找到跳过登录选项，尝试直接访问专业列表...');
          // 如果没有跳过选项，直接导航到目标页面
          await page.goto(this.config.baseUrl, { waitUntil: 'networkidle2' });
        }
      }

      return true;
    } catch (error) {
      console.error('处理登录时出错:', error);
      return false;
    }
  }

  /**
   * 滚动页面加载更多内容
   */
  private async scrollToLoadMore(page: Page, maxScrolls: number = 10): Promise<void> {
    let scrollCount = 0;
    let previousHeight = 0;

    while (scrollCount < maxScrolls) {
      // 滚动到页面底部
      await page.evaluate(() => {
        window.scrollTo(0, document.body.scrollHeight);
      });

      // 等待新内容加载
      await new Promise(resolve => setTimeout(resolve, this.config.scrollDelay));

      // 检查页面高度是否有变化
      const currentHeight = await page.evaluate(() => document.body.scrollHeight);
      
      if (currentHeight === previousHeight) {
        // 如果高度没有变化，可能已经加载完所有内容
        console.log('页面高度未变化，可能已加载完所有内容');
        break;
      }

      previousHeight = currentHeight;
      scrollCount++;
      console.log(`滚动第 ${scrollCount} 次，页面高度: ${currentHeight}`);
    }
  }

  /**
   * 从主页提取专业基本信息
   */
  private async extractMajorsList(page: Page): Promise<MajorBasicInfo[]> {
    try {
      this.progress.status = 'scraping_list';
      
      // 等待专业列表加载
      await page.waitForSelector('a[href*="/majr/"]', { timeout: 10000 });
      
      // 滚动加载更多专业
      await this.scrollToLoadMore(page, 20);

      // 提取专业信息
      const majors = await page.evaluate(() => {
        const majorElements = document.querySelectorAll('a[href*="/majr/"]');
        const majorsData: any[] = [];

        majorElements.forEach((element, index) => {
          try {
            const href = element.getAttribute('href');
            if (!href) return;

            // 构建完整的详情页URL
            const detailUrl = href.startsWith('http') ? href : `https://m.compassedu.hk${href}`;
            
            // 提取专业ID
            const idMatch = href.match(/\/majr\/(\d+)/);
            const id = idMatch ? idMatch[1] : `major_${index}`;

            // 提取专业标题
            const titleElement = element.querySelector('[class*="title"], h1, h2, h3, .major-title');
            const title = titleElement?.textContent?.trim() || '';

            // 提取大学名称
            const universityElement = element.querySelector('[class*="university"], [class*="school"], .university-name');
            const university = universityElement?.textContent?.trim() || '';

            // 提取大学logo
            const logoElement = element.querySelector('img[src*="logo"], img[alt*="logo"], .university-logo img');
            const universityLogo = logoElement?.getAttribute('src') || '';

            // 提取排名信息
            const rankingElements = element.querySelectorAll('[class*="rank"], [class*="排名"]');
            const ranking: any = {};
            
            rankingElements.forEach(rankEl => {
              const text = rankEl.textContent?.toLowerCase() || '';
              const numberMatch = text.match(/(\d+)/);
              const number = numberMatch ? parseInt(numberMatch[1]) : undefined;
              
              if (text.includes('qs') && number) ranking.qs = number;
              if (text.includes('times') && number) ranking.times = number;
              if ((text.includes('us') || text.includes('usnews')) && number) ranking.usNews = number;
            });

            // 提取位置信息
            const locationElement = element.querySelector('[class*="location"], [class*="地区"], .location');
            const location = locationElement?.textContent?.trim() || '';

            if (title && detailUrl) {
              majorsData.push({
                id,
                title,
                university,
                universityLogo: universityLogo ? (universityLogo.startsWith('http') ? universityLogo : `https://m.compassedu.hk${universityLogo}`) : undefined,
                detailUrl,
                ranking: Object.keys(ranking).length > 0 ? ranking : undefined,
                location: location || undefined
              });
            }
          } catch (error) {
            console.error('提取专业信息时出错:', error);
          }
        });

        return majorsData;
      });

      console.log(`成功提取 ${majors.length} 个专业的基本信息`);
      this.progress.totalMajors = majors.length;
      
      return majors;
    } catch (error) {
      console.error('提取专业列表失败:', error);
      throw error;
    }
  }

  /**
   * 带重试机制的页面导航
   */
  private async navigateWithRetry(page: Page, url: string, retries: number = this.config.maxRetries): Promise<void> {
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        logger.debug(`尝试导航到: ${url} (第${attempt}次)`, undefined, 'SCRAPER');
        await page.goto(url, { waitUntil: 'networkidle2', timeout: this.config.pageTimeout });
        return;
      } catch (error) {
        if (attempt === retries) {
          logger.error(`导航失败，已达最大重试次数: ${url}`, { error, attempts: attempt }, 'SCRAPER');
          throw error;
        }
        
        logger.retryAttempt(url, attempt, retries);
        await new Promise(resolve => setTimeout(resolve, this.config.delayBetweenRequests * attempt)); // 递增延迟
      }
    }
  }

  /**
   * 提取专业详情信息 - 使用增强版提取器
   */
  private async extractMajorDetails(page: Page, basicInfo: MajorBasicInfo): Promise<MajorDetailInfo> {
    const startTime = Date.now();
    
    try {
      logger.scrapingStart(basicInfo.detailUrl);
      
      // 导航到详情页（带重试）
      await this.navigateWithRetry(page, basicInfo.detailUrl);
      
      // 使用增强版数据提取器
      const rawDetailInfo = await EnhancedDataExtractor.extractMajorDetails(page, basicInfo);
      
      // 使用数据处理器清洗和验证数据
      const detailInfo = DataProcessor.processAndCleanData(rawDetailInfo);

      const duration = Date.now() - startTime;
      logger.scrapingSuccess(basicInfo.detailUrl, duration);
      
      return detailInfo;
    } catch (error) {
      const duration = Date.now() - startTime;
      logger.scrapingError(basicInfo.detailUrl, error);
      throw error;
    }
  }

  /**
   * 提取专业详情信息 - 原版方法（备用）
   */
  private async extractMajorDetailsOriginal(page: Page, basicInfo: MajorBasicInfo): Promise<MajorDetailInfo> {
    const startTime = Date.now();
    
    try {
      logger.scrapingStart(basicInfo.detailUrl);
      
      // 导航到详情页（带重试）
      await this.navigateWithRetry(page, basicInfo.detailUrl);
      
      // 滚动加载完整内容
      await this.scrollToLoadMore(page, 5);

      // 提取详细信息
      const detailInfo = await page.evaluate((basic) => {
        const result: any = { ...basic };
        
        // 初始化各个信息对象
        result.projectInfo = {};
        result.applicationRequirements = {};
        result.curriculum = {};
        result.additionalInfo = {};

        // 提取项目简介信息
        try {
          // 专业方向
          const directionEl = document.querySelector('[class*="direction"], [class*="方向"]');
          if (directionEl) result.projectInfo.direction = directionEl.textContent?.trim();

          // 项目类别
          const categoryEl = document.querySelector('[class*="category"], [class*="类别"], [class*="STEM"]');
          if (categoryEl) result.projectInfo.category = categoryEl.textContent?.trim();

          // 入学时间
          const admissionEl = document.querySelector('[class*="admission"], [class*="入学时间"], [class*="开学"]');
          if (admissionEl) result.projectInfo.admissionTime = admissionEl.textContent?.trim();

          // 项目时长
          const durationEl = document.querySelector('[class*="duration"], [class*="时长"], [class*="学制"]');
          if (durationEl) result.projectInfo.duration = durationEl.textContent?.trim();

          // 学费
          const tuitionEl = document.querySelector('[class*="tuition"], [class*="学费"], [class*="费用"]');
          if (tuitionEl) result.projectInfo.tuition = tuitionEl.textContent?.trim();

          // 项目规模
          const sizeEl = document.querySelector('[class*="size"], [class*="规模"], [class*="人数"]');
          if (sizeEl) {
            const sizeText = sizeEl.textContent?.trim();
            const sizeMatch = sizeText?.match(/(\d+)/);
            if (sizeMatch) result.projectInfo.programSize = parseInt(sizeMatch[1]);
          }

          // 平均GPA
          const gpaEl = document.querySelector('[class*="gpa"], [class*="绩点"], [class*="成绩"]');
          if (gpaEl) {
            const gpaText = gpaEl.textContent?.trim();
            const gpaMatch = gpaText?.match(/(\d+\.?\d*)/);
            if (gpaMatch) result.projectInfo.averageGPA = parseFloat(gpaMatch[1]);
          }

          // 国际学生比例
          const intlEl = document.querySelector('[class*="international"], [class*="国际学生"]');
          if (intlEl) result.projectInfo.internationalStudents = intlEl.textContent?.trim();

          // 男女比例
          const genderEl = document.querySelector('[class*="gender"], [class*="男女比例"], [class*="性别"]');
          if (genderEl) result.projectInfo.genderRatio = genderEl.textContent?.trim();

          // 就业率
          const employmentEl = document.querySelector('[class*="employment"], [class*="就业"], [class*="工作"]');
          if (employmentEl) result.projectInfo.employmentRate = employmentEl.textContent?.trim();

          // 平均薪资
          const salaryEl = document.querySelector('[class*="salary"], [class*="薪资"], [class*="起薪"]');
          if (salaryEl) result.projectInfo.averageSalary = salaryEl.textContent?.trim();
        } catch (error) {
          console.error('提取项目信息时出错:', error);
        }

        // 提取申请要求
        try {
          const requirementsSection = document.querySelector('[class*="requirement"], [class*="申请要求"]');
          if (requirementsSection) {
            result.applicationRequirements.academicRequirements = requirementsSection.textContent?.trim();
          }

          // 语言要求
          const languageSection = document.querySelector('[class*="language"], [class*="语言要求"]');
          if (languageSection) {
            const languageText = languageSection.textContent?.trim();
            result.applicationRequirements.languageRequirements = languageText;
          }

          // 申请截止时间
          const deadlineSection = document.querySelector('[class*="deadline"], [class*="截止"], [class*="申请时间"]');
          if (deadlineSection) {
            result.applicationRequirements.applicationDeadlines = deadlineSection.textContent?.trim();
          }
        } catch (error) {
          console.error('提取申请要求时出错:', error);
        }

        // 提取课程设置
        try {
          const curriculumSection = document.querySelector('[class*="curriculum"], [class*="课程"], [class*="学习内容"]');
          if (curriculumSection) {
            const curriculumText = curriculumSection.textContent?.trim();
            result.curriculum.description = curriculumText;
          }
        } catch (error) {
          console.error('提取课程信息时出错:', error);
        }

        // 提取其他信息
        try {
          const descriptionSection = document.querySelector('[class*="description"], [class*="简介"], [class*="介绍"]');
          if (descriptionSection) {
            result.additionalInfo.programDescription = descriptionSection.textContent?.trim();
          }
        } catch (error) {
          console.error('提取其他信息时出错:', error);
        }

        // 添加元数据
        result.metadata = {
          scrapedAt: new Date(),
          sourceUrl: window.location.href
        };

        return result;
      }, basicInfo);

      const duration = Date.now() - startTime;
      logger.scrapingSuccess(basicInfo.detailUrl, duration);
      
      return detailInfo as MajorDetailInfo;
    } catch (error) {
      const duration = Date.now() - startTime;
      logger.scrapingError(basicInfo.detailUrl, error);
      throw error;
    }
  }

  /**
   * 主要的爬取方法
   */
  async scrapeAllMajors(): Promise<ScrapingResult> {
    const startTime = Date.now();
    const result: ScrapingResult = {
      success: false,
      data: [],
      totalScraped: 0,
      failedUrls: [],
      duration: 0
    };

    try {
      logger.info('开始CompassEdu专业信息爬取任务', this.config, 'SCRAPER');
      
      // 初始化浏览器
      await this.initBrowser();
      const page = await this.createPage();

      logger.info('开始访问主页', { url: this.config.baseUrl }, 'SCRAPER');
      await this.navigateWithRetry(page, this.config.baseUrl);

      // 处理登录
      await this.handleLogin(page);

      // 提取专业列表
      logger.info('开始提取专业列表', undefined, 'SCRAPER');
      const majorsList = await this.extractMajorsList(page);

      if (majorsList.length === 0) {
        throw new Error('未能提取到任何专业信息');
      }

      logger.dataExtracted('专业列表', majorsList.length);
      this.progress.status = 'scraping_details';

      // 爬取每个专业的详细信息
      for (let i = 0; i < majorsList.length; i++) {
        const major = majorsList[i];
        this.progress.currentMajor = major.title;
        
        try {
          logger.scrapingProgress(i + 1, majorsList.length, major.title);
          
          const detailInfo = await this.extractMajorDetails(page, major);
          result.data!.push(detailInfo);
          result.totalScraped++;
          this.progress.scrapedMajors++;

          // 延迟以避免被反爬虫
          await new Promise(resolve => setTimeout(resolve, this.config.delayBetweenRequests));
          
        } catch (error) {
          logger.error(`爬取专业详情失败: ${major.title}`, { error }, 'SCRAPER');
          result.failedUrls.push(major.detailUrl);
          this.progress.errors.push(`${major.title}: ${error}`);
        }
      }

      result.success = true;
      this.progress.status = 'completed';
      logger.info(`爬取任务完成`, { 
        totalScraped: result.totalScraped, 
        failed: result.failedUrls.length,
        duration: `${Math.round((Date.now() - startTime) / 1000)}s`
      }, 'SCRAPER');

    } catch (error) {
      result.error = error instanceof Error ? error.message : String(error);
      this.progress.status = 'error';
      this.progress.errors.push(result.error);
      logger.error('爬取过程中出现严重错误', { error }, 'SCRAPER');
    } finally {
      // 关闭浏览器
      if (this.browser) {
        try {
          await this.browser.close();
          logger.info('浏览器已关闭', undefined, 'SCRAPER');
        } catch (closeError) {
          logger.warn('关闭浏览器时出现错误', { closeError }, 'SCRAPER');
        }
      }
      
      result.duration = Date.now() - startTime;
      logger.info('爬取任务结束', { 
        success: result.success,
        totalDuration: `${Math.round(result.duration / 1000)}s`
      }, 'SCRAPER');
    }

    return result;
  }

  /**
   * 获取爬取进度
   */
  getProgress(): ScrapingProgress {
    return { ...this.progress };
  }

  /**
   * 停止爬取
   */
  async stop(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }
}