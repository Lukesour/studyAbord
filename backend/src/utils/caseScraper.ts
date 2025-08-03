import puppeteer, { Browser, Page } from 'puppeteer';
import { 
  CaseBasicInfo, 
  CaseDetailInfo, 
  CaseScrapingConfig, 
  CaseScrapingResult, 
  CaseScrapingProgress 
} from '../types/case-scraper';
import { logger } from './logger';

export class CaseScraper {
  private browser: Browser | null = null;
  private config: CaseScrapingConfig;
  private progress: CaseScrapingProgress;
  private shouldStop: boolean = false;

  constructor(config?: Partial<CaseScrapingConfig>) {
    this.config = {
      baseUrl: 'https://m.compassedu.hk/offer/0/1',
      maxRetries: 3,
      delayBetweenRequests: 3000,
      scrollDelay: 4000,
      pageTimeout: 120000,
      headless: false,
      enableResourceBlocking: false,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_7_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.1.2 Mobile/15E148 Safari/604.1',
      maxCasesToScrape: 1000,
      maxScrollAttempts: 500,
      ...config
    };

    this.progress = {
      totalCases: 0,
      scrapedCases: 0,
      status: 'initializing',
      errors: [],
      startTime: new Date()
    };
  }

  /**
   * 初始化浏览器
   */
  private async initBrowser(): Promise<void> {
    try {
      logger.info('开始初始化浏览器', { headless: this.config.headless }, 'CASE_SCRAPER');
      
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
      
      logger.info('浏览器初始化成功', undefined, 'CASE_SCRAPER');
    } catch (error) {
      logger.error('浏览器初始化失败', { error }, 'CASE_SCRAPER');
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
        if (['image', 'stylesheet', 'font', 'media'].includes(resourceType)) {
          req.abort();
        } else if (url.includes('analytics') || url.includes('tracking') || url.includes('ads')) {
          req.abort();
        } else {
          req.continue();
        }
      });
      
      logger.info('已启用资源拦截', undefined, 'CASE_SCRAPER');
    } else {
      logger.info('已禁用资源拦截，允许加载所有资源', undefined, 'CASE_SCRAPER');
    }

    // 添加页面错误处理
    page.on('pageerror', (error) => {
      console.warn('页面错误:', error.message);
    });

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        console.warn('页面控制台错误:', msg.text());
      }
    });

    return page;
  }

  /**
   * 智能等待页面加载完成
   */
  private async waitForPageLoad(page: Page, timeout: number = 30000): Promise<void> {
    try {
      // 等待DOM内容加载完成
      await page.waitForSelector('body', { timeout: 10000 });
      
      // 额外等待确保动态内容加载
      await new Promise(resolve => setTimeout(resolve, 3000));
      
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
   * 智能滚动加载更多案例 - 专门用于案例列表页面
   */
  private async intelligentScroll(page: Page, maxScrolls: number = 500): Promise<void> {
    let scrollCount = 0;
    let previousCaseCount = 0;
    let noChangeCount = 0;
    let stableCount = 0;

    console.log('开始智能滚动加载更多案例...');
    console.log('注意：滚动加载仅在案例列表页面进行，详情页面不需要滚动');

    // 获取初始案例数量 - 专门针对CompassEdu案例列表页面
    previousCaseCount = await page.evaluate(() => {
      // CompassEdu案例列表页面的选择器
      const selectors = [
        'a[href*="/newst/"]', // 案例详情页链接 (主要选择器)
        '.offer-item a',      // offer项目链接
        '[class*="case"] a',  // 包含case类名的链接
        '[class*="offer"] a'  // 包含offer类名的链接
      ];
      
      let maxCount = 0;
      let bestSelector = '';
      
      for (const selector of selectors) {
        const elements = document.querySelectorAll(selector);
        if (elements.length > maxCount) {
          maxCount = elements.length;
          bestSelector = selector;
        }
      }
      
      console.log(`使用选择器 "${bestSelector}" 找到 ${maxCount} 个案例`);
      return maxCount;
    });
    
    console.log(`初始案例数量: ${previousCaseCount}`);

    while (scrollCount < maxScrolls && noChangeCount < 10 && stableCount < 5 && !this.shouldStop) {
      scrollCount++;
      console.log(`\n=== 第 ${scrollCount} 次加载尝试 ===`);

      // 专门针对CompassEdu案例列表页面的加载策略
      console.log('尝试触发更多案例加载...');
      
      // 1. 首先尝试滚动到页面底部
      await page.evaluate(() => {
        // 平滑滚动到底部
        window.scrollTo({
          top: document.body.scrollHeight,
          behavior: 'smooth'
        });
      });
      
      // 等待滚动完成
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // 2. 尝试调用可能的加载函数
      const loadMoreResult = await page.evaluate(() => {
        try {
          // 检查CompassEdu可能使用的加载函数
          const possibleFunctions = [
            'loadMore', 'getMore', 'nextPage', 'loadNext', 'fetchMore',
            'loadMoreOffers', 'loadMoreCases', 'getMoreData'
          ];
          
          for (const funcName of possibleFunctions) {
            if (typeof (window as any)[funcName] === 'function') {
              console.log(`调用${funcName}函数...`);
              (window as any)[funcName]();
              return { success: true, method: funcName + '函数' };
            }
          }
          
          // 尝试触发jQuery事件（如果网站使用jQuery）
          if (typeof (window as any).$ !== 'undefined') {
            console.log('尝试触发jQuery滚动事件...');
            (window as any).$(window).trigger('scroll');
            (window as any).$(document).trigger('scroll');
            return { success: true, method: 'jQuery事件触发' };
          }
          
          return { success: false, method: '未找到加载函数' };
        } catch (error) {
          return { success: false, method: '函数调用失败', error: String(error) };
        }
      });

      console.log(`加载函数调用结果:`, loadMoreResult);

      // 3. 触发各种可能的事件
      await page.evaluate(() => {
        // 触发滚动相关事件
        const events = ['scroll', 'resize', 'touchstart', 'touchend', 'touchmove'];
        events.forEach(eventType => {
          window.dispatchEvent(new Event(eventType, { bubbles: true }));
          document.dispatchEvent(new Event(eventType, { bubbles: true }));
        });
        
        // 模拟用户滚动行为
        const scrollEvent = new Event('scroll', { bubbles: true });
        window.dispatchEvent(scrollEvent);
        
        // 如果页面有特定的滚动容器，也触发其滚动事件
        const scrollContainers = document.querySelectorAll('[class*="scroll"], [class*="list"], [class*="container"]');
        scrollContainers.forEach(container => {
          container.dispatchEvent(scrollEvent);
        });
      });

      // 等待内容加载
      console.log('等待内容加载...');
      await new Promise(resolve => setTimeout(resolve, this.config.scrollDelay));

      // 检查是否有新案例加载 - 专门针对CompassEdu案例列表
      const currentCaseCount = await page.evaluate(() => {
        // 优先使用最可靠的选择器
        const selectors = [
          'a[href*="/newst/"]',     // CompassEdu案例详情页链接 (最准确)
          '.offer-item a',          // offer项目中的链接
          '[class*="case"] a',      // 包含case类名的链接
          '[class*="offer"] a',     // 包含offer类名的链接
          'a[href*="offer"]'        // 包含offer的链接
        ];
        
        let maxCount = 0;
        let bestSelector = '';
        
        for (const selector of selectors) {
          const elements = document.querySelectorAll(selector);
          if (elements.length > maxCount) {
            maxCount = elements.length;
            bestSelector = selector;
          }
        }
        
        // 输出调试信息
        if (maxCount > 0) {
          console.log(`当前使用选择器 "${bestSelector}" 检测到 ${maxCount} 个案例`);
        }
        
        return maxCount;
      });

      console.log(`案例数量变化: ${previousCaseCount} -> ${currentCaseCount}`);

      if (currentCaseCount > previousCaseCount) {
        const newCases = currentCaseCount - previousCaseCount;
        console.log(`✅ 成功加载 ${newCases} 个新案例!`);
        previousCaseCount = currentCaseCount;
        noChangeCount = 0;
        stableCount = 0;
      } else {
        noChangeCount++;
        stableCount++;
        console.log(`❌ 无新案例加载 (连续${noChangeCount}次)`);
      }

      // 尝试点击可能的"加载更多"按钮
      const buttonClicked = await this.detectAndClickLoadMore(page);
      if (buttonClicked) {
        console.log('点击了加载更多按钮，等待加载...');
        await new Promise(resolve => setTimeout(resolve, 3000));
        noChangeCount = 0;
        stableCount = 0;
      }

      // 检查是否到达页面底部
      const isAtBottom = await page.evaluate(() => {
        return window.innerHeight + window.pageYOffset >= document.body.scrollHeight - 100;
      });

      if (isAtBottom) {
        console.log('📍 已到达页面底部');
      }

      // 如果达到最大案例数，停止滚动
      if (this.config.maxCasesToScrape && currentCaseCount >= this.config.maxCasesToScrape) {
        console.log(`已达到最大案例数限制: ${this.config.maxCasesToScrape}`);
        break;
      }
    }

    const finalCount = await page.evaluate(() => {
      const selectors = [
        'a[href*="/newst/"]',
        '.offer-item a',
        '[class*="case"] a',
        '[class*="offer"] a'
      ];
      
      let maxCount = 0;
      for (const selector of selectors) {
        const count = document.querySelectorAll(selector).length;
        maxCount = Math.max(maxCount, count);
      }
      return maxCount;
    });

    console.log(`\n🎯 滚动加载完成!`);
    console.log(`📊 最终案例数量: ${finalCount}`);
    console.log(`🔄 总共尝试: ${scrollCount} 次`);
  }

  /**
   * 检测和点击加载更多按钮
   */
  private async detectAndClickLoadMore(page: Page): Promise<boolean> {
    const loadMoreSelectors = [
      // 中文按钮
      'button:contains("加载更多")',
      'button:contains("更多")',
      'button:contains("查看更多")',
      'a:contains("加载更多")',
      'a:contains("更多")',
      'div:contains("加载更多")',
      
      // 英文按钮
      'button:contains("Load More")',
      'button:contains("More")',
      'button:contains("Show More")',
      'a:contains("Load More")',
      
      // CSS类选择器
      '.load-more',
      '.loadmore',
      '.more-btn',
      '.show-more',
      '[class*="load-more"]',
      '[class*="loadmore"]',
      '[class*="more-btn"]',
      '[class*="show-more"]',
      'button[class*="more"]',
      'a[class*="more"]',
      
      // 通用按钮选择器
      'button[onclick*="more"]',
      'button[onclick*="load"]',
      'a[onclick*="more"]',
      'a[onclick*="load"]',
      
      // 分页相关
      '.pagination .next',
      '.pager .next',
      '[class*="pagination"] [class*="next"]',
      '[class*="pager"] [class*="next"]'
    ];
    
    for (const selector of loadMoreSelectors) {
      try {
        // 直接在页面中检测和点击按钮
        const buttonClicked = await page.evaluate((sel) => {
          // 处理 :contains 伪选择器
          if (sel.includes(':contains(')) {
            const match = sel.match(/^([^:]+):contains\("([^"]+)"\)$/);
            if (match) {
              const [, baseSelector, text] = match;
              const elements = document.querySelectorAll(baseSelector);
              for (let i = 0; i < elements.length; i++) {
                const el = elements[i];
                if (el.textContent && el.textContent.includes(text)) {
                  const rect = el.getBoundingClientRect();
                  const style = window.getComputedStyle(el);
                  if (rect.width > 0 && rect.height > 0 && 
                      style.visibility !== 'hidden' && 
                      style.display !== 'none' &&
                      style.opacity !== '0') {
                    
                    // 滚动到按钮位置
                    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    
                    // 点击按钮
                    (el as HTMLElement).click();
                    return true;
                  }
                }
              }
              return false;
            }
          }
          
          // 普通选择器
          const element = document.querySelector(sel);
          if (element) {
            const rect = element.getBoundingClientRect();
            const style = window.getComputedStyle(element);
            if (rect.width > 0 && rect.height > 0 && 
                style.visibility !== 'hidden' && 
                style.display !== 'none' &&
                style.opacity !== '0') {
              
              // 滚动到按钮位置
              element.scrollIntoView({ behavior: 'smooth', block: 'center' });
              
              // 点击按钮
              (element as HTMLElement).click();
              return true;
            }
          }
          return false;
        }, selector);
        
        if (buttonClicked) {
          console.log(`成功点击加载更多按钮: ${selector}`);
          await new Promise(resolve => setTimeout(resolve, 3000));
          return true;
        }
      } catch (selectorError) {
        // 继续尝试下一个选择器
      }
    }
    
    return false;
  }

  /**
   * 带重试机制的页面导航
   */
  private async navigateWithRetry(page: Page, url: string, retries: number = this.config.maxRetries): Promise<void> {
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        console.log(`导航到: ${url} (第${attempt}次尝试)`);
        
        await page.goto(url, { 
          waitUntil: 'domcontentloaded',
          timeout: this.config.pageTimeout 
        });
        
        await this.waitForPageLoad(page);
        return;
        
      } catch (error) {
        if (attempt === retries) {
          throw new Error(`导航失败，已达最大重试次数: ${url} - ${error}`);
        }
        
        console.warn(`导航失败，准备重试 (${attempt}/${retries}):`, error);
        await new Promise(resolve => setTimeout(resolve, this.config.delayBetweenRequests * attempt));
      }
    }
  }

  /**
   * 提取案例列表
   */
  private async extractCasesList(page: Page): Promise<CaseBasicInfo[]> {
    try {
      this.progress.status = 'scraping_list';
      console.log('开始提取案例列表...');

      // 等待页面加载
      await this.waitForPageLoad(page);

      // 使用智能滚动加载所有案例
      await this.intelligentScroll(page, this.config.maxScrollAttempts);
      
      // 提取案例信息
      const cases = await page.evaluate(() => {
        const casesData: any[] = [];
        
        // 扩展的选择器策略
        const selectors = [
          'a[href*="/newst/"]', // 案例详情页链接
          '.case-item a',
          '.offer-item a',
          '[class*="case"] a',
          '[class*="offer"] a',
          // 更通用的选择器
          'a[href*="newst"]',
          'a[href*="case"]',
          'a[href*="offer"]'
        ];

        let caseElements: NodeListOf<Element> | null = null;
        let maxCount = 0;
        let bestSelector = '';
        
        // 尝试所有选择器，选择找到最多元素的
        for (const selector of selectors) {
          const elements = document.querySelectorAll(selector);
          if (elements.length > maxCount) {
            maxCount = elements.length;
            caseElements = elements;
            bestSelector = selector;
          }
        }

        console.log(`最佳选择器 "${bestSelector}" 找到 ${maxCount} 个案例`);

        if (!caseElements || caseElements.length === 0) {
          console.error('未找到任何案例链接');
          return [];
        }

        caseElements.forEach((element, index) => {
          try {
            const linkElement = element as HTMLAnchorElement;
            const href = linkElement.getAttribute('href');
            if (!href) return;

            // 构建完整的详情页URL
            const detailUrl = href.startsWith('http') ? href : `https://m.compassedu.hk${href}`;
            
            // 提取案例ID
            const idMatch = href.match(/\/newst\/(\d+)/);
            const id = idMatch ? idMatch[1] : `case_${index}`;

            // 获取包含元素（可能是父级容器）
            const container = linkElement.closest('[class*="item"], [class*="card"], li, .case, .offer') || linkElement;

            // 提取案例标题
            let title = '';
            const titleSelectors = [
              '[class*="title"]',
              '[class*="name"]', 
              'h1', 'h2', 'h3', 'h4',
              '.case-title',
              '.offer-title'
            ];
            
            for (const selector of titleSelectors) {
              const titleEl = container.querySelector(selector);
              if (titleEl && titleEl.textContent?.trim()) {
                title = titleEl.textContent.trim();
                break;
              }
            }
            
            if (!title) {
              title = linkElement.textContent?.trim() || '';
            }

            // 从标题中提取大学和专业信息
            let university = '';
            let major = '';
            
            if (title) {
              // 解析标题格式，通常是 "大学名专业名研究生offer一枚"
              const titleMatch = title.match(/^(.+?)([^·]+)(?:研究生|硕士|博士|本科)?offer/);
              if (titleMatch) {
                const fullText = titleMatch[1];
                // 尝试分离大学名和专业名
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
                  // 如果无法分离，将前半部分作为大学名
                  const parts = fullText.split(/[·\-：:]/);
                  if (parts.length >= 2) {
                    university = parts[0].trim();
                    major = parts.slice(1).join('').trim();
                  } else {
                    university = fullText.trim();
                  }
                }
              }
            }

            // 提取学生背景信息
            let studentBackground = '';
            let gpa: number | undefined;
            
            const backgroundSelectors = [
              '[class*="background"]',
              '[class*="student"]',
              '[class*="info"]'
            ];
            
            for (const selector of backgroundSelectors) {
              const bgEl = container.querySelector(selector);
              if (bgEl && bgEl.textContent?.trim()) {
                studentBackground = bgEl.textContent.trim();
                
                // 尝试从背景信息中提取GPA
                const gpaMatch = studentBackground.match(/GPA\s*[：:]\s*(\d+\.?\d*)/i);
                if (gpaMatch) {
                  gpa = parseFloat(gpaMatch[1]);
                }
                break;
              }
            }

            // 提取录取结果（默认为offer，因为这是offer页面）
            const admissionResult = 'offer';

            // 提取录取年份
            let admissionYear = '';
            const yearMatch = title.match(/(\d{4}年\d{2}月)/);
            if (yearMatch) {
              admissionYear = yearMatch[1];
            }

            if (title && detailUrl) {
              casesData.push({
                id,
                title,
                detailUrl,
                university: university || '未知大学',
                major: major || '未知专业',
                studentBackground: studentBackground || '',
                gpa,
                admissionResult,
                admissionYear: admissionYear || ''
              });
            }
          } catch (error) {
            console.error('提取案例信息时出错:', error);
          }
        });

        return casesData;
      });

      console.log(`成功提取 ${cases.length} 个案例的基本信息`);
      this.progress.totalCases = cases.length;
      
      return cases;
    } catch (error) {
      console.error('提取案例列表失败:', error);
      throw error;
    }
  }

  /**
   * 提取案例详情信息
   */
  private async extractCaseDetails(page: Page, basicInfo: CaseBasicInfo): Promise<CaseDetailInfo> {
    const startTime = Date.now();
    
    try {
      console.log(`开始提取案例详情: ${basicInfo.title}`);
      
      // 导航到详情页
      await this.navigateWithRetry(page, basicInfo.detailUrl);
      
      // 详情页不需要滚动加载，只需要等待页面完全加载
      await this.waitForPageLoad(page);

      // 提取详细信息
      const detailInfo = await page.evaluate((basic) => {
        const result: any = { ...basic };
        
        // 初始化各个信息对象
        result.studentInfo = {};
        result.testScores = {};
        result.experiences = {};
        result.applicationDetails = {};
        result.additionalInfo = {};

        // 获取页面所有文本内容用于分析
        const pageText = document.body.textContent || '';
        const pageHtml = document.body.innerHTML || '';

        // 辅助函数：通过多种策略查找文本
        const findTextByKeywords = (keywords: string[], context?: Element): string => {
          const searchContext = context || document.body;
          
          for (const keyword of keywords) {
            // 1. 查找包含关键词的元素
            const elements = searchContext.querySelectorAll(`*:not(script):not(style)`);
            for (let i = 0; i < elements.length; i++) {
              const el = elements[i];
              const text = el.textContent || '';
              if (text.includes(keyword) && text.length < 500) {
                // 尝试获取相邻的值
                const parent = el.parentElement;
                if (parent) {
                  const siblings = Array.from(parent.children);
                  const index = siblings.indexOf(el as Element);
                  if (index >= 0 && index < siblings.length - 1) {
                    const nextSibling = siblings[index + 1] as Element;
                    const value = nextSibling.textContent?.trim();
                    if (value && value !== keyword) {
                      return value;
                    }
                  }
                }
                
                // 尝试从同一元素中提取值
                const cleanText = text.replace(keyword, '').trim();
                if (cleanText && cleanText.length > 0 && cleanText.length < 200) {
                  return cleanText;
                }
              }
            }
            
            // 2. 使用正则表达式在整个页面文本中查找
            const regex = new RegExp(keyword + '[：:：\\s]*([^\\n\\r]{1,100})', 'i');
            const match = pageText.match(regex);
            if (match && match[1]) {
              return match[1].trim();
            }
          }
          
          return '';
        };

        // 提取学生信息
        try {
          result.studentInfo.university = findTextByKeywords([
            '本科院校', '毕业院校', '学校', '大学'
          ]) || basic.studentBackground.split(' ')[0] || '';

          result.studentInfo.major = findTextByKeywords([
            '本科专业', '专业', '学习专业'
          ]);

          result.studentInfo.degree = findTextByKeywords([
            '应届生', '已毕业', '在读', '学历层次'
          ]);

          // GPA
          const gpaText = findTextByKeywords(['GPA', '绩点', '平均分']);
          if (gpaText) {
            const gpaMatch = gpaText.match(/(\d+\.?\d*)/);
            if (gpaMatch) {
              result.studentInfo.gpa = parseFloat(gpaMatch[1]);
            }
          }

          result.studentInfo.workExperience = findTextByKeywords([
            '工作经验', '工作年限', '工作经历'
          ]);
        } catch (error) {
          console.error('提取学生信息时出错:', error);
        }

        // 提取考试成绩
        try {
          const ieltsText = findTextByKeywords(['IELTS', '雅思']);
          if (ieltsText) {
            const ieltsMatch = ieltsText.match(/(\d+\.?\d*)/);
            if (ieltsMatch) {
              result.testScores.ielts = parseFloat(ieltsMatch[1]);
            }
          }

          const toeflText = findTextByKeywords(['TOEFL', '托福']);
          if (toeflText) {
            const toeflMatch = toeflText.match(/(\d+)/);
            if (toeflMatch) {
              result.testScores.toefl = parseInt(toeflMatch[1]);
            }
          }

          const greText = findTextByKeywords(['GRE']);
          if (greText) {
            const greMatch = greText.match(/(\d+)/);
            if (greMatch) {
              result.testScores.gre = parseInt(greMatch[1]);
            }
          }

          const gmatText = findTextByKeywords(['GMAT']);
          if (gmatText) {
            const gmatMatch = gmatText.match(/(\d+)/);
            if (gmatMatch) {
              result.testScores.gmat = parseInt(gmatMatch[1]);
            }
          }
        } catch (error) {
          console.error('提取考试成绩时出错:', error);
        }

        // 提取经历信息
        try {
          result.experiences.workExperience = findTextByKeywords([
            '工作经历', '工作经验', '职业经历'
          ]);

          result.experiences.internshipExperience = findTextByKeywords([
            '实习经历', '实习经验', '实习'
          ]);

          result.experiences.researchExperience = findTextByKeywords([
            '科研经历', '研究经历', '科研经验'
          ]);

          result.experiences.extracurricularActivities = findTextByKeywords([
            '课外活动', '社团活动', '志愿活动'
          ]);

          result.experiences.awardsHonors = findTextByKeywords([
            '获奖经历', '荣誉', '奖项', '获奖'
          ]);
        } catch (error) {
          console.error('提取经历信息时出错:', error);
        }

        // 提取申请详情
        try {
          result.applicationDetails.applicationRound = findTextByKeywords([
            '申请轮次', '申请批次', 'Round'
          ]);

          result.applicationDetails.personalStatementHighlights = findTextByKeywords([
            '个人陈述', 'PS', 'Personal Statement', '文书'
          ]);

          result.applicationDetails.recommendationLetters = findTextByKeywords([
            '推荐信', '推荐人', 'Recommendation'
          ]);

          result.applicationDetails.applicationTimeline = findTextByKeywords([
            '申请时间线', '申请流程', '时间安排'
          ]);

          result.applicationDetails.interviewExperience = findTextByKeywords([
            '面试经历', '面试', 'Interview'
          ]);
        } catch (error) {
          console.error('提取申请详情时出错:', error);
        }

        // 提取其他信息
        try {
          result.additionalInfo.scholarshipInfo = findTextByKeywords([
            '奖学金', '助学金', 'Scholarship'
          ]);

          result.additionalInfo.visaProcess = findTextByKeywords([
            '签证', 'Visa', '签证流程'
          ]);

          result.additionalInfo.preparationAdvice = findTextByKeywords([
            '申请建议', '准备建议', '经验分享', '申请心得'
          ]);
        } catch (error) {
          console.error('提取其他信息时出错:', error);
        }

        // 添加元数据
        result.metadata = {
          scrapedAt: new Date().toISOString(),
          sourceUrl: window.location.href,
          extractionMethod: 'case_scraper_v1',
          dataQualityScore: 0.7 // 基础质量评分
        };

        return result;
      }, basicInfo);

      const duration = Date.now() - startTime;
      console.log(`案例详情提取完成: ${basicInfo.title} (耗时: ${duration}ms)`);
      
      return detailInfo as CaseDetailInfo;
      
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error(`提取案例详情失败: ${basicInfo.title} (耗时: ${duration}ms)`, error);
      throw error;
    }
  }

  /**
   * 主要的爬取方法
   */
  async scrapeAllCases(): Promise<CaseScrapingResult> {
    const startTime = Date.now();
    const result: CaseScrapingResult = {
      success: false,
      data: [],
      totalScraped: 0,
      failedUrls: [],
      duration: 0
    };

    try {
      console.log('开始CompassEdu案例信息爬取任务');
      
      // 初始化浏览器
      await this.initBrowser();
      const page = await this.createPage();

      console.log('访问主页:', this.config.baseUrl);
      await this.navigateWithRetry(page, this.config.baseUrl);

      // 提取案例列表
      console.log('开始提取案例列表...');
      const casesList = await this.extractCasesList(page);

      if (casesList.length === 0) {
        throw new Error('未能提取到任何案例信息');
      }

      console.log(`发现 ${casesList.length} 个案例，开始提取详细信息...`);
      this.progress.status = 'scraping_details';

      // 爬取每个案例的详细信息
      for (let i = 0; i < casesList.length && !this.shouldStop; i++) {
        const caseInfo = casesList[i];
        this.progress.currentCase = caseInfo.title;
        
        try {
          console.log(`[${i + 1}/${casesList.length}] 正在处理: ${caseInfo.title}`);
          
          const detailInfo = await this.extractCaseDetails(page, caseInfo);
          result.data!.push(detailInfo);
          result.totalScraped++;
          this.progress.scrapedCases++;

          // 延迟以避免被反爬虫
          await new Promise(resolve => setTimeout(resolve, this.config.delayBetweenRequests));
          
        } catch (error) {
          console.error(`处理案例失败: ${caseInfo.title}`, error);
          result.failedUrls.push(caseInfo.detailUrl);
          this.progress.errors.push(`${caseInfo.title}: ${error}`);
          
          // 继续处理下一个案例
          continue;
        }
      }

      result.success = true;
      this.progress.status = 'completed';
      console.log(`爬取任务完成! 成功: ${result.totalScraped}, 失败: ${result.failedUrls.length}`);

      // 生成统计信息
      result.statistics = this.generateStatistics(result.data!);

    } catch (error) {
      result.error = error instanceof Error ? error.message : String(error);
      this.progress.status = 'error';
      this.progress.errors.push(result.error);
      console.error('爬取过程中出现严重错误:', error);
    } finally {
      // 关闭浏览器
      if (this.browser) {
        try {
          await this.browser.close();
          console.log('浏览器已关闭');
        } catch (closeError) {
          console.warn('关闭浏览器时出现错误:', closeError);
        }
      }
      
      result.duration = Date.now() - startTime;
      console.log(`总耗时: ${Math.round(result.duration / 1000)}秒`);
    }

    return result;
  }

  /**
   * 生成统计信息
   */
  private generateStatistics(cases: CaseDetailInfo[]): any {
    const universities = new Map<string, number>();
    const majors = new Map<string, number>();
    let offerCount = 0;
    let rejectCount = 0;
    let waitlistCount = 0;

    cases.forEach(caseInfo => {
      // 统计大学
      const uni = caseInfo.university;
      universities.set(uni, (universities.get(uni) || 0) + 1);

      // 统计专业
      const major = caseInfo.major;
      majors.set(major, (majors.get(major) || 0) + 1);

      // 统计录取结果
      switch (caseInfo.admissionResult) {
        case 'offer':
          offerCount++;
          break;
        case 'reject':
          rejectCount++;
          break;
        case 'waitlist':
          waitlistCount++;
          break;
      }
    });

    return {
      universitiesFound: universities.size,
      majorsFound: majors.size,
      offerCases: offerCount,
      rejectCases: rejectCount,
      waitlistCases: waitlistCount
    };
  }

  /**
   * 获取爬取进度
   */
  getProgress(): CaseScrapingProgress {
    const now = new Date();
    const elapsed = this.progress.startTime ? now.getTime() - this.progress.startTime.getTime() : 0;
    const rate = this.progress.scrapedCases / (elapsed / 1000); // 每秒处理数量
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