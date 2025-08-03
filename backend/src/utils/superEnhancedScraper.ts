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

export class SuperEnhancedCompassScraper {
  private browser: Browser | null = null;
  private config: ScrapingConfig;
  private progress: ScrapingProgress;
  private shouldStop: boolean = false;
  private networkRequests: any[] = [];

  constructor(config?: Partial<ScrapingConfig>) {
    this.config = {
      baseUrl: 'https://m.compassedu.hk/major/0/1',
      maxRetries: 3,
      delayBetweenRequests: 2000,
      scrollDelay: 3000,
      pageTimeout: 120000,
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
      console.log('🚀 初始化超级增强版浏览器...');
      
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
   * 创建页面并设置监控
   */
  private async createPage(): Promise<Page> {
    if (!this.browser) {
      throw new Error('浏览器未初始化');
    }

    const page = await this.browser.newPage();
    
    // 设置用户代理
    await page.setUserAgent(this.config.userAgent!);
    page.setDefaultTimeout(this.config.pageTimeout);
    
    // 监控网络请求
    await page.setRequestInterception(true);
    page.on('request', (req) => {
      const resourceType = req.resourceType();
      const url = req.url();
      
      // 记录所有请求
      this.networkRequests.push({
        url,
        method: req.method(),
        resourceType,
        timestamp: Date.now()
      });
      
      // 只拦截不必要的资源
      if (['image', 'stylesheet', 'font', 'media'].includes(resourceType)) {
        req.abort();
      } else {
        req.continue();
      }
    });

    // 监控响应
    page.on('response', (response) => {
      const url = response.url();
      if (url.includes('major') || url.includes('api') || url.includes('ajax')) {
        console.log(`📡 API响应: ${response.status()} ${url}`);
      }
    });

    return page;
  }

  /**
   * 超级智能滚动 - 多策略组合
   */
  private async superIntelligentScroll(page: Page): Promise<void> {
    console.log('🔄 开始超级智能滚动...');
    
    let totalScrolls = 0;
    let consecutiveNoChange = 0;
    let lastMajorCount = 0;
    let bestMajorCount = 0;
    const maxScrolls = 2000;
    const maxNoChange = 30;
    
    // 滚动策略数组
    const scrollStrategies = [
      // 策略1: 标准滚动到底部
      () => page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)),
      
      // 策略2: 渐进式滚动
      () => page.evaluate(() => {
        for (let i = 0; i < 10; i++) {
          window.scrollBy(0, window.innerHeight * 0.1);
        }
      }),
      
      // 策略3: 快速连续滚动
      () => page.evaluate(() => {
        window.scrollTo(0, document.body.scrollHeight);
        setTimeout(() => window.scrollTo(0, document.body.scrollHeight), 100);
        setTimeout(() => window.scrollTo(0, document.body.scrollHeight), 200);
      }),
      
      // 策略4: 模拟用户滚动
      () => page.evaluate(() => {
        const scrollHeight = document.body.scrollHeight;
        const steps = 20;
        const stepSize = scrollHeight / steps;
        
        for (let i = 0; i < steps; i++) {
          setTimeout(() => {
            window.scrollTo(0, stepSize * (i + 1));
            window.dispatchEvent(new Event('scroll'));
          }, i * 50);
        }
      }),
      
      // 策略5: 触发各种事件
      () => page.evaluate(() => {
        window.scrollTo(0, document.body.scrollHeight);
        
        // 触发多种事件
        const events = ['scroll', 'resize', 'touchstart', 'touchmove', 'touchend', 'mousemove', 'click'];
        events.forEach(eventType => {
          window.dispatchEvent(new Event(eventType, { bubbles: true }));
        });
        
        // 模拟键盘事件
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'End' }));
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown' }));
      })
    ];
    
    while (totalScrolls < maxScrolls && consecutiveNoChange < maxNoChange && !this.shouldStop) {
      totalScrolls++;
      
      // 获取当前专业数量
      const currentMajorCount = await this.getMajorCount(page);
      
      console.log(`🔄 滚动第 ${totalScrolls} 次，专业数: ${lastMajorCount} -> ${currentMajorCount}`);
      
      // 检查是否有新内容
      if (currentMajorCount > lastMajorCount) {
        consecutiveNoChange = 0;
        lastMajorCount = currentMajorCount;
        bestMajorCount = Math.max(bestMajorCount, currentMajorCount);
        console.log(`✅ 发现新专业！总数: ${currentMajorCount}`);
      } else {
        consecutiveNoChange++;
        console.log(`⏳ 无新内容 (${consecutiveNoChange}/${maxNoChange})`);
      }
      
      // 选择滚动策略
      const strategyIndex = totalScrolls % scrollStrategies.length;
      await scrollStrategies[strategyIndex]();
      
      // 尝试点击加载更多按钮
      const buttonClicked = await this.findAndClickLoadMore(page);
      if (buttonClicked) {
        consecutiveNoChange = 0;
        console.log('🎯 成功点击加载更多按钮');
        await new Promise(resolve => setTimeout(resolve, 5000));
      }
      
      // 动态调整等待时间
      let waitTime = this.config.scrollDelay;
      if (consecutiveNoChange > 10) waitTime *= 2;
      if (consecutiveNoChange > 20) waitTime *= 3;
      
      await new Promise(resolve => setTimeout(resolve, waitTime));
      
      // 每20次滚动进行深度检查
      if (totalScrolls % 20 === 0) {
        console.log('🔍 进行深度检查...');
        await this.deepPageAnalysis(page);
        await new Promise(resolve => setTimeout(resolve, 10000));
      }
      
      // 每50次滚动尝试刷新页面策略
      if (totalScrolls % 50 === 0 && consecutiveNoChange > 15) {
        console.log('🔄 尝试页面刷新策略...');
        await this.refreshPageStrategy(page);
      }
    }
    
    console.log(`🏁 滚动完成！总滚动次数: ${totalScrolls}，最终专业数: ${bestMajorCount}`);
  }

  /**
   * 获取专业数量
   */
  private async getMajorCount(page: Page): Promise<number> {
    return await page.evaluate(() => {
      const selectors = [
        'a[href*="/majr/"]',
        'a[href*="major"]',
        'a[href*="/program/"]',
        '[data-major-id]',
        '[data-program-id]'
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
   * 寻找并点击加载更多按钮
   */
  private async findAndClickLoadMore(page: Page): Promise<boolean> {
    return await page.evaluate(() => {
      // 扩展的按钮选择器
      const buttonSelectors = [
        // 中文按钮
        'button:contains("加载更多")',
        'button:contains("更多")',
        'button:contains("查看更多")',
        'button:contains("下一页")',
        'a:contains("加载更多")',
        'a:contains("更多")',
        'a:contains("下一页")',
        'div:contains("加载更多")',
        'span:contains("加载更多")',
        
        // 英文按钮
        'button:contains("Load More")',
        'button:contains("More")',
        'button:contains("Next")',
        'a:contains("Load More")',
        
        // CSS类选择器
        '.load-more', '.loadmore', '.more-btn', '.show-more', '.next-page',
        '[class*="load-more"]', '[class*="loadmore"]', '[class*="more-btn"]',
        '[class*="show-more"]', '[class*="next"]', '[class*="page"]',
        
        // 通用选择器
        'button[onclick*="more"]', 'button[onclick*="load"]', 'button[onclick*="next"]',
        'a[onclick*="more"]', 'a[onclick*="load"]', 'a[onclick*="next"]',
        
        // ID选择器
        '#load-more', '#loadmore', '#more-btn', '#next-page'
      ];
      
      // 处理 :contains 伪选择器的函数
      const findElementsWithText = (baseSelector: string, text: string) => {
        const elements = document.querySelectorAll(baseSelector);
        return Array.from(elements).filter(el => 
          el.textContent && el.textContent.includes(text)
        );
      };
      
      for (const selector of buttonSelectors) {
        let elements: Element[] = [];
        
        // 处理 :contains 选择器
        if (selector.includes(':contains(')) {
          const match = selector.match(/^([^:]+):contains\("([^"]+)"\)$/);
          if (match) {
            const [, baseSelector, text] = match;
            elements = findElementsWithText(baseSelector, text);
          }
        } else {
          elements = Array.from(document.querySelectorAll(selector));
        }
        
        for (const element of elements) {
          const rect = element.getBoundingClientRect();
          const style = window.getComputedStyle(element);
          
          // 检查元素是否可见
          if (rect.width > 0 && rect.height > 0 && 
              style.visibility !== 'hidden' && 
              style.display !== 'none' &&
              style.opacity !== '0') {
            
            // 滚动到元素位置
            element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            
            // 等待一下再点击
            setTimeout(() => {
              (element as HTMLElement).click();
            }, 500);
            
            return true;
          }
        }
      }
      
      return false;
    });
  }

  /**
   * 深度页面分析
   */
  private async deepPageAnalysis(page: Page): Promise<void> {
    const analysis = await page.evaluate(() => {
      const result: any = {
        pageHeight: document.body.scrollHeight,
        windowHeight: window.innerHeight,
        scrollPosition: window.pageYOffset,
        visibleElements: 0,
        hiddenElements: 0,
        loadingElements: []
      };
      
      // 检查是否有加载指示器
      const loadingSelectors = [
        '[class*="loading"]', '[class*="spinner"]', '[class*="loader"]',
        '[id*="loading"]', '[id*="spinner"]', '[id*="loader"]'
      ];
      
      loadingSelectors.forEach(selector => {
        const elements = document.querySelectorAll(selector);
        if (elements.length > 0) {
          result.loadingElements.push({
            selector,
            count: elements.length,
            visible: Array.from(elements).some(el => {
              const style = window.getComputedStyle(el);
              return style.display !== 'none' && style.visibility !== 'hidden';
            })
          });
        }
      });
      
      return result;
    });
    
    console.log('🔍 深度分析结果:', analysis);
    
    // 如果发现加载元素，等待更长时间
    if (analysis.loadingElements.length > 0) {
      console.log('⏳ 发现加载元素，延长等待时间...');
      await new Promise(resolve => setTimeout(resolve, 8000));
    }
  }

  /**
   * 页面刷新策略
   */
  private async refreshPageStrategy(page: Page): Promise<void> {
    console.log('🔄 执行页面刷新策略...');
    
    try {
      // 尝试执行JavaScript刷新
      await page.evaluate(() => {
        // 尝试触发可能的刷新函数
        if (typeof window.location.reload === 'function') {
          // 不实际刷新，只是为了触发可能的监听器
        }
        
        // 尝试触发可能的AJAX加载
        const event = new Event('DOMContentLoaded');
        document.dispatchEvent(event);
        
        // 模拟用户活动
        const userEvents = [
          new Event('focus'),
          new Event('blur'),
          new MouseEvent('mousemove', { clientX: 100, clientY: 100 }),
          new TouchEvent('touchstart', { touches: [] as any })
        ];
        
        userEvents.forEach(event => {
          try {
            document.dispatchEvent(event);
          } catch (e) {
            // 忽略错误
          }
        });
      });
      
      await new Promise(resolve => setTimeout(resolve, 5000));
    } catch (error) {
      console.warn('⚠️ 页面刷新策略执行失败:', error);
    }
  }

  /**
   * 提取专业列表
   */
  private async extractMajorsList(page: Page): Promise<MajorBasicInfo[]> {
    try {
      console.log('📚 开始提取专业列表...');
      
      // 等待页面加载
      await new Promise(resolve => setTimeout(resolve, 5000));
      
      // 执行超级智能滚动
      await this.superIntelligentScroll(page);
      
      // 提取专业信息
      const majors = await page.evaluate(() => {
        const majorsData: any[] = [];
        
        // 使用最全面的选择器
        const selectors = [
          'a[href*="/majr/"]',
          'a[href*="major"]',
          'a[href*="/program/"]',
          '[data-major-id] a',
          '[data-program-id] a'
        ];

        let bestElements: NodeListOf<Element> | null = null;
        let maxCount = 0;
        
        for (const selector of selectors) {
          const elements = document.querySelectorAll(selector);
          if (elements.length > maxCount) {
            maxCount = elements.length;
            bestElements = elements;
          }
        }

        console.log(`找到 ${maxCount} 个专业链接`);

        if (bestElements) {
          bestElements.forEach((element, index) => {
            try {
              const linkElement = element as HTMLAnchorElement;
              const href = linkElement.getAttribute('href');
              if (!href) return;

              const detailUrl = href.startsWith('http') ? href : `https://m.compassedu.hk${href}`;
              const idMatch = href.match(/\/majr\/(\d+)/);
              const id = idMatch ? idMatch[1] : `major_${index}`;

              const container = linkElement.closest('[class*="item"], [class*="card"], li') || linkElement;
              
              let title = linkElement.textContent?.trim() || '';
              let university = '';
              
              // 从标题中提取大学名称
              if (title) {
                const patterns = [
                  /^([^·]+)·/,
                  /^([^-]+)-/,
                  /^([^：]+)：/,
                  /^([^:]+):/,
                  /^(.*?学院)/,
                  /^(.*?大学)/,
                  /^(.*?理工)/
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
        }

        return majorsData;
      });

      console.log(`✅ 成功提取 ${majors.length} 个专业的基本信息`);
      this.progress.totalMajors = majors.length;
      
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
      console.log('🚀 开始超级增强版CompassEdu专业信息爬取任务');
      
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
      
      // 只返回基本信息，不爬取详情（为了快速测试）
      result.data = majorsList.map(major => ({
        ...major,
        projectInfo: {},
        applicationRequirements: { languageRequirements: [] },
        curriculum: { coreSubjects: [], electiveSubjects: [], specializations: [], practicalComponents: [] },
        additionalInfo: {},
        metadata: {
          scrapedAt: new Date().toISOString(),
          sourceUrl: major.detailUrl,
          extractionMethod: 'super_enhanced_scraper'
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