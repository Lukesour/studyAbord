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

export class EnhancedCompassScraper {
  private browser: Browser | null = null;
  private config: ScrapingConfig;
  private progress: ScrapingProgress;
  private shouldStop: boolean = false;

  constructor(config?: Partial<ScrapingConfig>) {
    this.config = {
      baseUrl: 'https://m.compassedu.hk/major/0/1',
      maxRetries: 3,
      delayBetweenRequests: 3000,
      scrollDelay: 4000, // 增加滚动延迟
      pageTimeout: 120000, // 增加页面超时时间
      headless: false,
      enableResourceBlocking: false, // 默认不启用资源拦截，允许网站正常加载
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
      logger.info('开始初始化浏览器', { headless: this.config.headless }, 'ENHANCED_SCRAPER');
      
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
      
      logger.info('浏览器初始化成功', undefined, 'ENHANCED_SCRAPER');
    } catch (error) {
      logger.error('浏览器初始化失败', { error }, 'ENHANCED_SCRAPER');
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
      
      logger.info('已启用资源拦截，将拦截图片、CSS、字体等资源', undefined, 'ENHANCED_SCRAPER');
    } else {
      logger.info('已禁用资源拦截，允许加载所有资源以确保网站正常功能', undefined, 'ENHANCED_SCRAPER');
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
   * 智能滚动加载更多内容 - 增强版（基于发现的loadMore函数）
   */
  private async intelligentScroll(page: Page, maxScrolls: number = 500): Promise<void> {
    let scrollCount = 0;
    let previousMajorCount = 0;
    let noChangeCount = 0;
    let stableCount = 0;

    console.log('开始智能滚动加载更多内容...');

    // 获取初始专业数量
    previousMajorCount = await page.evaluate(() => {
      return document.querySelectorAll('a[href*="/majr/"]').length;
    });
    
    console.log(`初始专业数量: ${previousMajorCount}`);

    while (scrollCount < maxScrolls && noChangeCount < 10 && stableCount < 5 && !this.shouldStop) {
      scrollCount++;
      console.log(`\n=== 第 ${scrollCount} 次加载尝试 ===`);

      // 首先尝试直接调用loadMore函数
      const loadMoreResult = await page.evaluate(() => {
        try {
          // 检查是否存在loadMore函数
          if (typeof (window as any).loadMore === 'function') {
            console.log('调用loadMore函数...');
            (window as any).loadMore();
            return { success: true, method: 'loadMore函数' };
          }
          
          // 如果没有loadMore函数，尝试其他可能的函数
          const possibleFunctions = ['getMore', 'nextPage', 'loadNext', 'fetchMore'];
          for (const funcName of possibleFunctions) {
            if (typeof (window as any)[funcName] === 'function') {
              console.log(`调用${funcName}函数...`);
              (window as any)[funcName]();
              return { success: true, method: funcName + '函数' };
            }
          }
          
          return { success: false, method: '未找到加载函数' };
        } catch (error) {
          return { success: false, method: '函数调用失败', error: String(error) };
        }
      });

      console.log(`加载函数调用结果:`, loadMoreResult);

      // 如果函数调用失败，尝试滚动触发
      if (!loadMoreResult.success) {
        console.log('尝试通过滚动触发加载...');
        await page.evaluate(() => {
          // 滚动到底部
          window.scrollTo(0, document.body.scrollHeight);
          
          // 触发各种事件
          const events = ['scroll', 'resize', 'touchstart', 'touchend'];
          events.forEach(eventType => {
            window.dispatchEvent(new Event(eventType, { bubbles: true }));
          });
        });
      }

      // 等待内容加载
      console.log('等待内容加载...');
      await new Promise(resolve => setTimeout(resolve, 4000));

      // 检查是否有新专业加载
      const currentMajorCount = await page.evaluate(() => {
        return document.querySelectorAll('a[href*="/majr/"]').length;
      });

      console.log(`专业数量变化: ${previousMajorCount} -> ${currentMajorCount}`);

      if (currentMajorCount > previousMajorCount) {
        const newMajors = currentMajorCount - previousMajorCount;
        console.log(`✅ 成功加载 ${newMajors} 个新专业!`);
        previousMajorCount = currentMajorCount;
        noChangeCount = 0;
        stableCount = 0;
      } else {
        noChangeCount++;
        stableCount++;
        console.log(`❌ 无新专业加载 (连续${noChangeCount}次)`);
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

      // 如果连续多次无变化，尝试更激进的方法
      if (noChangeCount >= 3) {
        console.log('尝试更激进的加载方法...');
        
        // 尝试直接发送AJAX请求
        const ajaxResult = await page.evaluate(() => {
          try {
            // 尝试使用jQuery发送请求
            if ((window as any).$ && typeof (window as any).$.post === 'function') {
              console.log('尝试使用jQuery发送AJAX请求...');
              (window as any).$.post('/school/getmajors', {}, function(data: any) {
                console.log('AJAX请求成功:', data);
              });
              return { success: true, method: 'jQuery AJAX' };
            }
            
            // 尝试使用fetch
            if (typeof window.fetch === 'function') {
              console.log('尝试使用fetch发送请求...');
              fetch('/school/getmajors', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: ''
              }).then(response => response.json()).then(data => {
                console.log('Fetch请求成功:', data);
              });
              return { success: true, method: 'fetch' };
            }
            
            return { success: false, method: '无可用的AJAX方法' };
          } catch (error) {
            return { success: false, method: 'AJAX请求失败', error: String(error) };
          }
        });

        console.log('AJAX请求结果:', ajaxResult);
        
        if (ajaxResult.success) {
          await new Promise(resolve => setTimeout(resolve, 5000));
        }
      }
    }

    const finalCount = await page.evaluate(() => {
      return document.querySelectorAll('a[href*="/majr/"]').length;
    });

    console.log(`\n🎯 滚动加载完成!`);
    console.log(`📊 最终专业数量: ${finalCount}`);
    console.log(`📈 总共加载: ${finalCount - (previousMajorCount - (finalCount - previousMajorCount))} 个新专业`);
    console.log(`🔄 总共尝试: ${scrollCount} 次`);
  }

  /**
   * 增强的加载更多按钮检测和点击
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
   * 多轮滚动加载，确保获取所有专业
   */
  private async performMultiRoundScrolling(page: Page): Promise<void> {
    console.log('开始多轮滚动加载...');
    
    let round = 1;
    let totalMajorsFound = 0;
    let previousMajorsCount = 0;
    let stableRounds = 0;
    const maxRounds = 15;
    
    while (round <= maxRounds && stableRounds < 5) {
      console.log(`第 ${round} 轮滚动开始...`);
      
      // 执行智能滚动
      await this.intelligentScroll(page);
      
      // 检查当前专业数量
      const currentMajorsCount = await page.evaluate(() => {
        const selectors = [
          'a[href*="/majr/"]',
          'a[href*="major"]',
          'a[href*="/program/"]'
        ];
        
        let maxCount = 0;
        for (const selector of selectors) {
          const count = document.querySelectorAll(selector).length;
          maxCount = Math.max(maxCount, count);
        }
        return maxCount;
      });
      
      console.log(`第 ${round} 轮滚动完成，发现 ${currentMajorsCount} 个专业`);
      
      if (currentMajorsCount === previousMajorsCount) {
        stableRounds++;
        console.log(`专业数量稳定 (${stableRounds}/2)`);
      } else {
        stableRounds = 0;
        totalMajorsFound = currentMajorsCount;
      }
      
      previousMajorsCount = currentMajorsCount;
      round++;
      
      // 如果发现新内容，额外等待
      if (stableRounds === 0) {
        console.log('发现新内容，等待页面稳定...');
        await new Promise(resolve => setTimeout(resolve, 5000));
        
        // 尝试触发更多懒加载
        await page.evaluate(() => {
          // 模拟用户交互
          const events = ['scroll', 'resize', 'touchstart', 'mousemove'];
          events.forEach(eventType => {
            window.dispatchEvent(new Event(eventType, { bubbles: true }));
          });
          
          // 触发可能的AJAX请求
          if (typeof window.fetch === 'function') {
            // 不实际发送请求，只是触发可能的监听器
          }
        });
        
        await new Promise(resolve => setTimeout(resolve, 3000));
      }
    }
    
    console.log(`多轮滚动完成，总共进行了 ${round - 1} 轮，最终发现 ${totalMajorsFound} 个专业`);
  }

  /**
   * 无限滚动加载 - 专门针对动态加载优化
   */
  private async infiniteScroll(page: Page): Promise<void> {
    console.log('开始无限滚动加载...');
    
    let scrollAttempts = 0;
    let consecutiveNoChange = 0;
    let lastMajorCount = 0;
    let maxConsecutiveNoChange = 20; // 连续20次无变化才停止
    let maxScrollAttempts = 1000; // 最大滚动次数
    
    while (scrollAttempts < maxScrollAttempts && consecutiveNoChange < maxConsecutiveNoChange && !this.shouldStop) {
      scrollAttempts++;
      
      // 获取当前专业数量
      const currentMajorCount = await page.evaluate(() => {
        const selectors = [
          'a[href*="/majr/"]',
          'a[href*="major"]',
          'a[href*="/program/"]'
        ];
        
        let maxCount = 0;
        for (const selector of selectors) {
          const count = document.querySelectorAll(selector).length;
          maxCount = Math.max(maxCount, count);
        }
        return maxCount;
      });
      
      console.log(`无限滚动第 ${scrollAttempts} 次，当前专业数: ${currentMajorCount}`);
      
      // 检查是否有新内容
      if (currentMajorCount > lastMajorCount) {
        consecutiveNoChange = 0;
        lastMajorCount = currentMajorCount;
        console.log(`发现新专业，总数增加到: ${currentMajorCount}`);
      } else {
        consecutiveNoChange++;
        console.log(`无新内容 (${consecutiveNoChange}/${maxConsecutiveNoChange})`);
      }
      
      // 执行多种滚动策略
      await page.evaluate((attempt) => {
        const strategies = [
          // 策略1: 滚动到底部
          () => window.scrollTo(0, document.body.scrollHeight),
          // 策略2: 渐进式滚动
          () => window.scrollBy(0, window.innerHeight),
          // 策略3: 快速滚动
          () => {
            window.scrollTo(0, document.body.scrollHeight);
            window.dispatchEvent(new Event('scroll'));
          },
          // 策略4: 模拟用户滚动
          () => {
            for (let i = 0; i < 5; i++) {
              window.scrollBy(0, window.innerHeight * 0.2);
            }
          }
        ];
        
        const strategy = strategies[attempt % strategies.length];
        strategy();
        
        // 触发各种事件
        ['scroll', 'resize', 'touchstart', 'mousemove'].forEach(eventType => {
          window.dispatchEvent(new Event(eventType, { bubbles: true }));
        });
        
      }, scrollAttempts);
      
      // 尝试点击加载更多按钮
      const loadMoreClicked = await this.detectAndClickLoadMore(page);
      if (loadMoreClicked) {
        consecutiveNoChange = 0; // 重置计数器
        console.log('成功点击加载更多按钮');
      }
      
      // 动态调整等待时间
      let waitTime = 2000;
      if (consecutiveNoChange > 5) {
        waitTime = 5000; // 如果连续无变化，增加等待时间
      }
      if (consecutiveNoChange > 10) {
        waitTime = 8000; // 进一步增加等待时间
      }
      
      await new Promise(resolve => setTimeout(resolve, waitTime));
      
      // 每10次滚动进行一次深度等待和检查
      if (scrollAttempts % 10 === 0) {
        console.log('进行深度等待和检查...');
        await new Promise(resolve => setTimeout(resolve, 10000));
        
        // 尝试触发更多的懒加载
        await page.evaluate(() => {
          // 模拟用户交互
          const events = [
            new Event('focus'),
            new Event('blur'),
            new KeyboardEvent('keydown', { key: 'PageDown' }),
            new KeyboardEvent('keydown', { key: 'End' }),
            new MouseEvent('click', { clientX: window.innerWidth / 2, clientY: window.innerHeight / 2 })
          ];
          
          events.forEach(event => {
            document.dispatchEvent(event);
          });
          
          // 尝试触发可能的AJAX加载
          if (typeof window.fetch === 'function') {
            // 不实际发送请求，只是为了触发可能的监听器
            console.log('Fetch API available');
          }
        });
      }
    }
    
    console.log(`无限滚动完成，总共滚动 ${scrollAttempts} 次，最终发现 ${lastMajorCount} 个专业`);
  }

  /**
   * 提取专业列表 - 增强版
   */
  private async extractMajorsList(page: Page): Promise<MajorBasicInfo[]> {
    try {
      this.progress.status = 'scraping_list';
      console.log('开始提取专业列表...');

      // 等待页面加载
      await this.waitForPageLoad(page);

      // 使用无限滚动加载，确保获取所有专业
      await this.infiniteScroll(page);
      
      // 额外的多轮滚动作为备份
      await this.performMultiRoundScrolling(page);

      // 提取专业信息
      const majors = await page.evaluate(() => {
        const majorsData: any[] = [];
        
        // 扩展的选择器策略
        const selectors = [
          'a[href*="/majr/"]',
          'a[href*="major"]',
          'a[href*="/program/"]',
          '[class*="major-item"] a',
          '[class*="program-item"] a',
          '[class*="course-item"] a',
          '[class*="degree-item"] a',
          '.major-list a',
          '.program-list a',
          '.course-list a',
          '[data-major-id] a',
          '[data-program-id] a',
          // 更通用的选择器
          'a[href*="majr"]',
          'a[href*="program"]',
          'a[href*="course"]',
          'a[href*="degree"]'
        ];

        let majorElements: NodeListOf<Element> | null = null;
        let maxCount = 0;
        let bestSelector = '';
        
        // 尝试所有选择器，选择找到最多元素的
        for (const selector of selectors) {
          const elements = document.querySelectorAll(selector);
          if (elements.length > maxCount) {
            maxCount = elements.length;
            majorElements = elements;
            bestSelector = selector;
          }
        }

        console.log(`最佳选择器 "${bestSelector}" 找到 ${maxCount} 个专业`);

        // 如果还是没找到，尝试更宽泛的搜索
        if (!majorElements || majorElements.length === 0) {
          console.log('尝试更宽泛的搜索策略...');
          const broadSelectors = [
            'a[href*="edu"]',
            'a[href*="study"]',
            'a[href*="university"]',
            'a[href*="college"]',
            'a[href*="school"]'
          ];
          
          for (const selector of broadSelectors) {
            const elements = document.querySelectorAll(selector);
            if (elements.length > maxCount) {
              maxCount = elements.length;
              majorElements = elements;
              bestSelector = selector;
            }
          }
        }

        if (!majorElements || majorElements.length === 0) {
          console.error('未找到任何专业链接');
          return [];
        }

        majorElements.forEach((element, index) => {
          try {
            const linkElement = element as HTMLAnchorElement;
            const href = linkElement.getAttribute('href');
            if (!href) return;

            // 构建完整的详情页URL
            const detailUrl = href.startsWith('http') ? href : `https://m.compassedu.hk${href}`;
            
            // 提取专业ID
            const idMatch = href.match(/\/majr\/(\d+)/);
            const id = idMatch ? idMatch[1] : `major_${index}`;

            // 获取包含元素（可能是父级容器）
            const container = linkElement.closest('[class*="item"], [class*="card"], li, .major, .program') || linkElement;

            // 提取专业标题 - 多种策略
            let title = '';
            const titleSelectors = [
              '[class*="title"]',
              '[class*="name"]', 
              'h1', 'h2', 'h3', 'h4',
              '.major-title',
              '.program-title'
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

            // 提取大学名称 - 从专业标题中提取
            let university = '';
            
            // 首先尝试从标题中提取大学名称
            if (title) {
              const universityPatterns = [
                /^([^·]+)·/,  // 匹配 "大学名·专业名" 格式
                /^([^-]+)-/,  // 匹配 "大学名-专业名" 格式
                /^([^：]+)：/, // 匹配 "大学名：专业名" 格式
                /^([^:]+):/,  // 匹配 "大学名:专业名" 格式
                /^(.*?学院)/,  // 匹配以"学院"结尾的大学名
                /^(.*?大学)/,  // 匹配以"大学"结尾的大学名
                /^(.*?理工)/,  // 匹配以"理工"结尾的大学名
              ];
              
              for (const pattern of universityPatterns) {
                const match = title.match(pattern);
                if (match && match[1]) {
                  university = match[1].trim();
                  break;
                }
              }
            }
            
            // 如果从标题提取失败，尝试从DOM元素提取
            if (!university) {
              const universitySelectors = [
                '[class*="university"]',
                '[class*="school"]',
                '[class*="college"]',
                '.university-name',
                '.school-name'
              ];
              
              for (const selector of universitySelectors) {
                const uniEl = container.querySelector(selector);
                if (uniEl && uniEl.textContent?.trim()) {
                  university = uniEl.textContent.trim();
                  break;
                }
              }
            }

            // 提取大学logo
            let universityLogo = '';
            const logoEl = container.querySelector('img[src*="logo"], img[alt*="logo"], .university-logo img, .school-logo img');
            if (logoEl) {
              const src = logoEl.getAttribute('src');
              if (src) {
                universityLogo = src.startsWith('http') ? src : `https://m.compassedu.hk${src}`;
              }
            }

            // 提取排名信息
            const ranking: any = {};
            const rankingElements = container.querySelectorAll('[class*="rank"], [class*="排名"], .ranking');
            
            rankingElements.forEach(rankEl => {
              const text = rankEl.textContent?.toLowerCase() || '';
              const numberMatch = text.match(/(\d+)/);
              const number = numberMatch ? parseInt(numberMatch[1]) : undefined;
              
              if (number) {
                if (text.includes('qs')) ranking.qs = number;
                else if (text.includes('times')) ranking.times = number;
                else if (text.includes('us') || text.includes('usnews')) ranking.usNews = number;
              }
            });

            // 提取位置信息
            let location = '';
            const locationSelectors = [
              '[class*="location"]',
              '[class*="地区"]',
              '[class*="city"]',
              '.location'
            ];
            
            for (const selector of locationSelectors) {
              const locEl = container.querySelector(selector);
              if (locEl && locEl.textContent?.trim()) {
                location = locEl.textContent.trim();
                break;
              }
            }

            // 提取专业类别
            let category = '';
            const categorySelectors = [
              '[class*="category"]',
              '[class*="type"]',
              '[class*="field"]',
              '.category',
              '.major-type'
            ];
            
            for (const selector of categorySelectors) {
              const catEl = container.querySelector(selector);
              if (catEl && catEl.textContent?.trim()) {
                category = catEl.textContent.trim();
                break;
              }
            }

            if (title && detailUrl) {
              majorsData.push({
                id,
                title,
                university: university || '未知大学',
                universityLogo: universityLogo || undefined,
                detailUrl,
                ranking: Object.keys(ranking).length > 0 ? ranking : undefined,
                location: location || undefined,
                category: category || undefined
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
   * 提取专业详情信息 - 增强版
   */
  private async extractMajorDetails(page: Page, basicInfo: MajorBasicInfo): Promise<MajorDetailInfo> {
    const startTime = Date.now();
    
    try {
      console.log(`开始提取专业详情: ${basicInfo.title}`);
      
      // 导航到详情页
      await this.navigateWithRetry(page, basicInfo.detailUrl);
      
      // 智能滚动加载完整内容
      await this.intelligentScroll(page, 10);

      // 提取详细信息
      const detailInfo = await page.evaluate((basic) => {
        const result: any = { ...basic };
        
        // 初始化各个信息对象
        result.projectInfo = {};
        result.applicationRequirements = { languageRequirements: [] };
        result.curriculum = { 
          coreSubjects: [], 
          electiveSubjects: [], 
          specializations: [], 
          practicalComponents: [] 
        };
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

        // 提取项目信息
        try {
          // 专业方向/细分方向
          result.projectInfo.direction = findTextByKeywords([
            '专业方向', '研究方向', '学习方向', '细分方向', 'Specialization', 'Track'
          ]);

          // 项目类别
          result.projectInfo.category = findTextByKeywords([
            'STEM', '项目类别', '专业类别', '学科类别', 'Category'
          ]);

          // 入学时间
          result.projectInfo.admissionTime = findTextByKeywords([
            '入学时间', '开学时间', '入学季', '开课时间', 'Start Date', 'Intake'
          ]);

          // 项目时长
          result.projectInfo.duration = findTextByKeywords([
            '项目时长', '学制', '课程时长', '学习时间', 'Duration', 'Length'
          ]);

          // 学费
          result.projectInfo.tuition = findTextByKeywords([
            '学费', '费用', '总费用', 'Tuition', 'Fee', 'Cost'
          ]);

          // 项目规模
          const sizeText = findTextByKeywords([
            '项目规模', '班级规模', '学生人数', 'Class Size', 'Cohort Size'
          ]);
          if (sizeText) {
            const sizeMatch = sizeText.match(/(\d+)/);
            if (sizeMatch) {
              result.projectInfo.programSize = parseInt(sizeMatch[1]);
            }
          }

          // 平均GPA
          const gpaText = findTextByKeywords([
            '平均GPA', '平均绩点', '录取GPA', 'Average GPA', 'GPA'
          ]);
          if (gpaText) {
            const gpaMatch = gpaText.match(/(\d+\.?\d*)/);
            if (gpaMatch) {
              result.projectInfo.averageGPA = parseFloat(gpaMatch[1]);
            }
          }

          // 国际学生比例
          result.projectInfo.internationalStudents = findTextByKeywords([
            '国际学生', '国际学生比例', 'International Students'
          ]);

          // 男女比例
          result.projectInfo.genderRatio = findTextByKeywords([
            '男女比例', '性别比例', 'Gender Ratio'
          ]);

          // 就业率
          result.projectInfo.employmentRate = findTextByKeywords([
            '就业率', '就业比例', 'Employment Rate', 'Job Placement'
          ]);

          // 平均薪资
          result.projectInfo.averageSalary = findTextByKeywords([
            '平均薪资', '起薪', '薪资水平', 'Average Salary', 'Starting Salary'
          ]);

        } catch (error) {
          console.error('提取项目信息时出错:', error);
        }

        // 提取申请要求
        try {
          // 学术要求
          result.applicationRequirements.academicRequirements = findTextByKeywords([
            '学术要求', '申请要求', '入学要求', 'Academic Requirements', 'Admission Requirements'
          ]);

          // 语言要求
          const languageText = findTextByKeywords([
            '语言要求', '英语要求', 'Language Requirements', 'English Requirements'
          ]);
          
          if (languageText) {
            // 解析语言要求
            const requirements: any[] = [];
            
            // TOEFL
            const toeflMatch = languageText.match(/TOEFL[：:\s]*(\d+)/i);
            if (toeflMatch) {
              requirements.push({
                type: 'TOEFL',
                required: true,
                minScore: toeflMatch[1]
              });
            }
            
            // IELTS
            const ieltsMatch = languageText.match(/IELTS[：:\s]*(\d+\.?\d*)/i);
            if (ieltsMatch) {
              requirements.push({
                type: 'IELTS',
                required: true,
                minScore: ieltsMatch[1]
              });
            }
            
            // GRE
            const greMatch = languageText.match(/GRE[：:\s]*(\d+)/i);
            if (greMatch) {
              requirements.push({
                type: 'GRE',
                required: true,
                minScore: greMatch[1]
              });
            }
            
            // GMAT
            const gmatMatch = languageText.match(/GMAT[：:\s]*(\d+)/i);
            if (gmatMatch) {
              requirements.push({
                type: 'GMAT',
                required: true,
                minScore: gmatMatch[1]
              });
            }
            
            result.applicationRequirements.languageRequirements = requirements;
          }

          // 申请截止时间
          result.applicationRequirements.applicationDeadlines = findTextByKeywords([
            '申请截止', '截止时间', '申请时间', 'Application Deadline', 'Deadline'
          ]);

          // 其他要求
          result.applicationRequirements.additionalRequirements = findTextByKeywords([
            '其他要求', '额外要求', '补充要求', 'Additional Requirements'
          ]);

        } catch (error) {
          console.error('提取申请要求时出错:', error);
        }

        // 提取课程设置
        try {
          const curriculumText = findTextByKeywords([
            '课程设置', '课程安排', '学习内容', 'Curriculum', 'Courses'
          ]);
          
          if (curriculumText) {
            result.curriculum.description = curriculumText;
            
            // 尝试提取具体课程
            const courseMatches = curriculumText.match(/([A-Z][a-zA-Z\s]+(?:Course|课程|科目))/g);
            if (courseMatches) {
              result.curriculum.coreSubjects = courseMatches.slice(0, 10); // 限制数量
            }
          }

          // 细分方向
          const specializationText = findTextByKeywords([
            '细分方向', '专业方向', '研究方向', 'Specializations', 'Tracks'
          ]);
          
          if (specializationText) {
            const specs = specializationText.split(/[,，、]/).map(s => s.trim()).filter(s => s.length > 0);
            result.curriculum.specializations = specs.slice(0, 5);
          }

        } catch (error) {
          console.error('提取课程信息时出错:', error);
        }

        // 提取其他信息
        try {
          // 项目描述
          result.additionalInfo.programDescription = findTextByKeywords([
            '项目简介', '专业介绍', '项目介绍', 'Program Description', 'Overview'
          ]);

          // 就业前景
          result.additionalInfo.careerProspects = findTextByKeywords([
            '就业前景', '职业发展', '就业方向', 'Career Prospects', 'Career Opportunities'
          ]);

          // 申请建议
          result.additionalInfo.applicationTips = findTextByKeywords([
            '申请建议', '申请提示', '申请攻略', 'Application Tips', 'Application Advice'
          ]);

        } catch (error) {
          console.error('提取其他信息时出错:', error);
        }

        // 添加元数据
        result.metadata = {
          scrapedAt: new Date().toISOString(),
          sourceUrl: window.location.href,
          extractionMethod: 'enhanced_scraper_v2',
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
      console.log('开始增强版CompassEdu专业信息爬取任务');
      
      // 初始化浏览器
      await this.initBrowser();
      const page = await this.createPage();

      console.log('访问主页:', this.config.baseUrl);
      await this.navigateWithRetry(page, this.config.baseUrl);

      // 提取专业列表
      console.log('开始提取专业列表...');
      const majorsList = await this.extractMajorsList(page);

      if (majorsList.length === 0) {
        throw new Error('未能提取到任何专业信息');
      }

      console.log(`发现 ${majorsList.length} 个专业，开始提取详细信息...`);
      this.progress.status = 'scraping_details';

      // 爬取每个专业的详细信息
      for (let i = 0; i < majorsList.length && !this.shouldStop; i++) {
        const major = majorsList[i];
        this.progress.currentMajor = major.title;
        
        try {
          console.log(`[${i + 1}/${majorsList.length}] 正在处理: ${major.title}`);
          
          const detailInfo = await this.extractMajorDetails(page, major);
          result.data!.push(detailInfo);
          result.totalScraped++;
          this.progress.scrapedMajors++;

          // 延迟以避免被反爬虫
          await new Promise(resolve => setTimeout(resolve, this.config.delayBetweenRequests));
          
        } catch (error) {
          console.error(`处理专业失败: ${major.title}`, error);
          result.failedUrls.push(major.detailUrl);
          this.progress.errors.push(`${major.title}: ${error}`);
          
          // 继续处理下一个专业
          continue;
        }
      }

      result.success = true;
      this.progress.status = 'completed';
      console.log(`爬取任务完成! 成功: ${result.totalScraped}, 失败: ${result.failedUrls.length}`);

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
   * 获取爬取进度
   */
  getProgress(): ScrapingProgress {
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
}