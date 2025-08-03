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

export class WaitBasedCompassScraper {
  private browser: Browser | null = null;
  private config: ScrapingConfig;
  private progress: ScrapingProgress;
  private shouldStop: boolean = false;

  constructor(config?: Partial<ScrapingConfig>) {
    this.config = {
      baseUrl: 'https://m.compassedu.hk/major/0/1',
      maxRetries: 3,
      delayBetweenRequests: 2000,
      scrollDelay: 8000, // 大幅增加等待时间
      pageTimeout: 180000, // 3分钟超时
      headless: false,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_7_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.1.2 Mobile/15E148 Safari/604.1',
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
      console.log('🚀 初始化等待优化版浏览器...');
      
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
      
      console.log('✅ 浏览器初始化成功');
    } catch (error) {
      console.error('❌ 浏览器初始化失败:', error);
      throw new Error(`浏览器初始化失败: ${error}`);
    }
  }

  /**
   * 创建页面
   */
  private async createPage(): Promise<Page> {
    if (!this.browser) {
      throw new Error('浏览器未初始化');
    }

    const page = await this.browser.newPage();
    
    // 设置用户代理
    await page.setUserAgent(this.config.userAgent!);
    page.setDefaultTimeout(this.config.pageTimeout);
    
    // 不拦截任何请求，让页面完全加载
    console.log('📡 允许所有网络请求以确保完整加载');
    
    return page;
  }

  /**
   * 等待页面完全加载
   */
  private async waitForCompleteLoad(page: Page): Promise<void> {
    console.log('⏳ 等待页面完全加载...');
    
    try {
      // 等待DOM加载
      await page.waitForSelector('body', { timeout: 30000 });
      
      // 等待网络空闲
      await new Promise(resolve => setTimeout(resolve, 5000));
      
      // 额外等待时间确保动态内容加载
      await new Promise(resolve => setTimeout(resolve, 10000));
      
      console.log('✅ 页面加载完成');
    } catch (error) {
      console.warn('⚠️ 页面加载等待超时，继续执行:', error);
    }
  }

  /**
   * 慢速滚动并等待内容加载
   */
  private async slowScrollWithWait(page: Page): Promise<void> {
    console.log('🐌 开始慢速滚动并等待内容加载...');
    
    let scrollCount = 0;
    let lastMajorCount = 0;
    let stableCount = 0;
    const maxScrolls = 200;
    const maxStableCount = 10;
    
    while (scrollCount < maxScrolls && stableCount < maxStableCount && !this.shouldStop) {
      scrollCount++;
      
      console.log(`📜 第 ${scrollCount} 次滚动...`);
      
      // 获取当前专业数量
      const currentMajorCount = await page.evaluate(() => {
        const links = document.querySelectorAll('a[href*="/majr/"]');
        return links.length;
      });
      
      console.log(`当前专业数量: ${currentMajorCount}`);
      
      // 检查是否有新内容
      if (currentMajorCount > lastMajorCount) {
        stableCount = 0;
        lastMajorCount = currentMajorCount;
        console.log(`✅ 发现新专业！总数: ${currentMajorCount}`);
      } else {
        stableCount++;
        console.log(`⏳ 无新内容 (${stableCount}/${maxStableCount})`);
      }
      
      // 执行滚动
      await page.evaluate(() => {
        // 滚动到页面底部
        window.scrollTo(0, document.body.scrollHeight);
        
        // 触发滚动事件
        window.dispatchEvent(new Event('scroll', { bubbles: true }));
        
        // 触发其他可能的事件
        window.dispatchEvent(new Event('resize', { bubbles: true }));
        window.dispatchEvent(new Event('touchstart', { bubbles: true }));
      });
      
      // 关键：等待足够长的时间让内容加载
      console.log(`⏰ 等待 ${this.config.scrollDelay}ms 让内容加载...`);
      await new Promise(resolve => setTimeout(resolve, this.config.scrollDelay));
      
      // 每5次滚动进行额外的长时间等待
      if (scrollCount % 5 === 0) {
        console.log('🔄 进行深度等待...');
        await new Promise(resolve => setTimeout(resolve, 15000)); // 15秒深度等待
        
        // 再次检查专业数量
        const afterWaitCount = await page.evaluate(() => {
          return document.querySelectorAll('a[href*="/majr/"]').length;
        });
        
        if (afterWaitCount > currentMajorCount) {
          console.log(`🎉 深度等待后发现更多专业: ${afterWaitCount}`);
          lastMajorCount = afterWaitCount;
          stableCount = 0;
        }
      }
      
      // 每10次滚动输出页面状态
      if (scrollCount % 10 === 0) {
        const pageInfo = await page.evaluate(() => {
          return {
            scrollHeight: document.body.scrollHeight,
            scrollTop: window.pageYOffset,
            windowHeight: window.innerHeight,
            majorLinks: document.querySelectorAll('a[href*="/majr/"]').length
          };
        });
        
        console.log('📊 页面状态:', pageInfo);
      }
    }
    
    console.log(`🏁 滚动完成！总滚动次数: ${scrollCount}，最终专业数: ${lastMajorCount}`);
  }

  /**
   * 提取专业列表
   */
  private async extractMajorsList(page: Page): Promise<MajorBasicInfo[]> {
    try {
      console.log('📚 开始提取专业列表...');
      
      // 等待页面完全加载
      await this.waitForCompleteLoad(page);
      
      // 慢速滚动并等待内容加载
      await this.slowScrollWithWait(page);
      
      // 最终提取所有专业信息
      const majors = await page.evaluate(() => {
        const majorsData: any[] = [];
        const links = document.querySelectorAll('a[href*="/majr/"]');
        
        console.log(`开始提取 ${links.length} 个专业链接`);
        
        links.forEach((element, index) => {
          try {
            const linkElement = element as HTMLAnchorElement;
            const href = linkElement.getAttribute('href');
            if (!href) return;

            const detailUrl = href.startsWith('http') ? href : `https://m.compassedu.hk${href}`;
            const idMatch = href.match(/\/majr\/(\d+)/);
            const id = idMatch ? idMatch[1] : `major_${index}`;

            // 获取专业标题
            let title = linkElement.textContent?.trim() || '';
            
            // 尝试从父容器获取更完整的标题
            const container = linkElement.closest('[class*="item"], [class*="card"], li, div');
            if (container && !title) {
              const titleElements = container.querySelectorAll('h1, h2, h3, h4, h5, h6, [class*="title"], [class*="name"]');
              for (let i = 0; i < titleElements.length; i++) {
                const titleText = titleElements[i].textContent?.trim();
                if (titleText && titleText.length > title.length) {
                  title = titleText;
                }
              }
            }
            
            // 提取大学名称
            let university = '';
            if (title) {
              const patterns = [
                /^([^·]+)·/,
                /^([^-]+)-/,
                /^([^：]+)：/,
                /^([^:]+):/,
                /^(.*?学院)/,
                /^(.*?大学)/,
                /^(.*?理工)/,
                /^(.*?Institute)/,
                /^(.*?University)/,
                /^(.*?College)/
              ];
              
              for (const pattern of patterns) {
                const match = title.match(pattern);
                if (match && match[1]) {
                  university = match[1].trim();
                  break;
                }
              }
            }

            if (title && detailUrl) {
              majorsData.push({
                id,
                title,
                university: university || '未知大学',
                detailUrl
              });
            }
          } catch (error) {
            console.error('提取专业信息时出错:', error);
          }
        });

        return majorsData;
      });

      console.log(`✅ 成功提取 ${majors.length} 个专业的基本信息`);
      this.progress.totalMajors = majors.length;
      
      // 显示前20个专业作为预览
      console.log('\n📋 专业列表预览:');
      majors.slice(0, 20).forEach((major, index) => {
        console.log(`${index + 1}. ${major.title} - ${major.university}`);
      });
      
      return majors;
    } catch (error) {
      console.error('❌ 提取专业列表失败:', error);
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
      console.log('🚀 开始等待优化版CompassEdu专业信息爬取任务');
      
      await this.initBrowser();
      const page = await this.createPage();

      console.log('🌐 访问主页:', this.config.baseUrl);
      await page.goto(this.config.baseUrl, { 
        waitUntil: 'domcontentloaded',
        timeout: this.config.pageTimeout 
      });

      // 提取专业列表
      const majorsList = await this.extractMajorsList(page);

      if (majorsList.length === 0) {
        throw new Error('未能提取到任何专业信息');
      }

      console.log(`🎯 发现 ${majorsList.length} 个专业`);
      
      // 转换为详细信息格式（只包含基本信息）
      result.data = majorsList.map(major => ({
        ...major,
        projectInfo: {},
        applicationRequirements: { languageRequirements: [] },
        curriculum: { coreSubjects: [], electiveSubjects: [], specializations: [], practicalComponents: [] },
        additionalInfo: {},
        metadata: {
          scrapedAt: new Date(),
          sourceUrl: major.detailUrl,
          extractionMethod: 'wait_based_scraper'
        }
      })) as MajorDetailInfo[];
      
      result.totalScraped = majorsList.length;
      result.success = true;
      this.progress.status = 'completed';

    } catch (error) {
      result.error = error instanceof Error ? error.message : String(error);
      this.progress.status = 'error';
      console.error('❌ 爬取过程中出现错误:', error);
    } finally {
      if (this.browser) {
        await this.browser.close();
      }
      result.duration = Date.now() - startTime;
    }

    return result;
  }

  getProgress(): ScrapingProgress {
    return { ...this.progress };
  }

  async stop(): Promise<void> {
    this.shouldStop = true;
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }
}