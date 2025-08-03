import puppeteer, { Browser, Page } from 'puppeteer';
import { logger } from './logger';
import { query, transaction } from '../database/postgres-connection';

/**
 * CompassEdu Enhanced Case Scraper
 * 专门针对 https://m.compassedu.hk/offer/0/1 的增强型案例爬虫
 * 
 * 功能：
 * 1. 爬取案例列表页面，处理无限滚动加载
 * 2. 提取每个案例的详细信息
 * 3. 按照学校->专业->案例的三级结构存储到PostgreSQL
 */

export interface CaseBasicInfo {
  id: string;
  title: string;
  detailUrl: string;
  university: string;
  major: string;
  studentBackground: string;
  admissionYear: string;
}

export interface CaseDetailInfo extends CaseBasicInfo {
  // 录取详情
  studentName: string;
  admissionUniversity: string;
  admissionMajor: string;
  graduationUniversity: string;
  undergraduateMajor: string;
  basicBackground: string;
  
  // 主要经历
  mainExperiences: string[];
  
  // 元数据
  scrapedAt: string;
  sourceUrl: string;
}

export interface ScrapingConfig {
  baseUrl: string;
  maxCases: number;
  scrollDelay: number;
  pageTimeout: number;
  headless: boolean;
  maxScrollAttempts: number;
  delayBetweenRequests: number;
}

export interface ScrapingProgress {
  totalCasesFound: number;
  casesProcessed: number;
  casesStored: number;
  currentStatus: string;
  errors: string[];
  startTime: Date;
}

export class CompassEduEnhancedScraper {
  private browser: Browser | null = null;
  private config: ScrapingConfig;
  private progress: ScrapingProgress;

  constructor(config?: Partial<ScrapingConfig>) {
    this.config = {
      baseUrl: 'https://m.compassedu.hk/offer/0/1',
      maxCases: 1000,
      scrollDelay: 3000,
      pageTimeout: 60000,
      headless: false,
      maxScrollAttempts: 100,
      delayBetweenRequests: 2000,
      ...config
    };

    this.progress = {
      totalCasesFound: 0,
      casesProcessed: 0,
      casesStored: 0,
      currentStatus: 'initializing',
      errors: [],
      startTime: new Date()
    };
  }

  /**
   * 主要爬取方法
   */
  async scrapeAllCases(): Promise<void> {
    try {
      logger.info('开始CompassEdu案例爬取', { config: this.config }, 'COMPASS_SCRAPER');
      
      await this.initBrowser();
      const page = await this.createPage();
      
      // 步骤1: 爬取案例列表，处理无限滚动
      this.progress.currentStatus = 'scraping_case_list';
      const caseList = await this.scrapeCaseList(page);
      this.progress.totalCasesFound = caseList.length;
      
      logger.info(`发现 ${caseList.length} 个案例`, undefined, 'COMPASS_SCRAPER');
      
      // 步骤2: 逐个爬取案例详情
      this.progress.currentStatus = 'scraping_case_details';
      await this.scrapeAndStoreCaseDetails(page, caseList);
      
      this.progress.currentStatus = 'completed';
      logger.info('案例爬取完成', { 
        totalFound: this.progress.totalCasesFound,
        processed: this.progress.casesProcessed,
        stored: this.progress.casesStored 
      }, 'COMPASS_SCRAPER');
      
    } catch (error) {
      this.progress.currentStatus = 'error';
      this.progress.errors.push(String(error));
      logger.error('案例爬取失败', { error }, 'COMPASS_SCRAPER');
      throw error;
    } finally {
      await this.cleanup();
    }
  }

  /**
   * 初始化浏览器
   */
  private async initBrowser(): Promise<void> {
    this.browser = await puppeteer.launch({
      headless: this.config.headless,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-web-security',
        '--disable-features=VizDisplayCompositor'
      ],
      defaultViewport: {
        width: 375,
        height: 812,
        isMobile: true,
        hasTouch: true
      }
    });
  }

  /**
   * 创建页面
   */
  private async createPage(): Promise<Page> {
    if (!this.browser) throw new Error('浏览器未初始化');
    
    const page = await this.browser.newPage();
    page.setDefaultTimeout(this.config.pageTimeout);
    
    // 设置移动端用户代理
    await page.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 14_7_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.1.2 Mobile/15E148 Safari/604.1');
    
    return page;
  }

  /**
   * 爬取案例列表，处理无限滚动
   */
  private async scrapeCaseList(page: Page): Promise<CaseBasicInfo[]> {
    logger.info('开始爬取案例列表', { url: this.config.baseUrl }, 'COMPASS_SCRAPER');
    
    await page.goto(this.config.baseUrl, { waitUntil: 'networkidle2' });
    
    // 等待页面加载
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    let allCases: CaseBasicInfo[] = [];
    let scrollAttempts = 0;
    let noNewCasesCount = 0;
    
    while (scrollAttempts < this.config.maxScrollAttempts && noNewCasesCount < 5) {
      // 提取当前页面的案例
      const currentCases = await this.extractCasesFromCurrentPage(page);
      const previousCount = allCases.length;
      
      // 合并案例（去重）
      const newCases = currentCases.filter(newCase => 
        !allCases.some(existingCase => existingCase.detailUrl === newCase.detailUrl)
      );
      
      allCases.push(...newCases);
      
      logger.info(`滚动 ${scrollAttempts + 1}: 发现 ${newCases.length} 个新案例，总计 ${allCases.length} 个`, undefined, 'COMPASS_SCRAPER');
      
      if (newCases.length === 0) {
        noNewCasesCount++;
      } else {
        noNewCasesCount = 0;
      }
      
      // 检查是否达到最大案例数
      if (allCases.length >= this.config.maxCases) {
        logger.info(`已达到最大案例数限制: ${this.config.maxCases}`, undefined, 'COMPASS_SCRAPER');
        break;
      }
      
      // 滚动到页面底部
      await this.scrollToLoadMore(page);
      await new Promise(resolve => setTimeout(resolve, this.config.scrollDelay));
      
      scrollAttempts++;
    }
    
    return allCases.slice(0, this.config.maxCases);
  }

  /**
   * 从当前页面提取案例信息
   */
  private async extractCasesFromCurrentPage(page: Page): Promise<CaseBasicInfo[]> {
    return await page.evaluate(() => {
      const cases: any[] = [];
      
      // 查找所有案例链接
      const caseLinks = document.querySelectorAll('a[href*="/newst/"]');
      
      caseLinks.forEach((link, index) => {
        try {
          const href = link.getAttribute('href');
          if (!href) return;
          
          const detailUrl = href.startsWith('http') ? href : `https://m.compassedu.hk${href}`;
          const id = href.match(/\/newst\/(\d+)/)?.[1] || `case_${index}`;
          
          // 查找案例容器
          const container = link.closest('[class*="offer"], [class*="case"], .item') || link.parentElement;
          if (!container) return;
          
          // 提取标题
          const titleEl = container.querySelector('[class*="title"], h1, h2, h3, .name') || link;
          const title = titleEl?.textContent?.trim() || '';
          
          // 提取大学和专业信息
          let university = '';
          let major = '';
          
          // 查找包含大学和专业信息的元素
          const infoElements = container.querySelectorAll('*');
          for (let i = 0; i < infoElements.length; i++) {
            const el = infoElements[i];
            const text = el.textContent?.trim() || '';
            
            // 匹配大学名称模式
            if (text.includes('大学') || text.includes('学院') || text.includes('理工') || text.includes('科技')) {
              if (text.length < 100 && !university) {
                university = text;
              }
            }
            
            // 匹配专业名称模式
            if ((text.includes('硕士') || text.includes('学士') || text.includes('博士') || 
                 text.includes('理学') || text.includes('工学') || text.includes('文学') ||
                 text.includes('管理') || text.includes('经济') || text.includes('法学')) && 
                text.length < 100 && !major) {
              major = text;
            }
          }
          
          // 从标题中提取信息
          if (!university || !major) {
            const titleParts = title.split(/[·\-：:]/);
            if (titleParts.length >= 2) {
              if (!university) university = titleParts[0].trim();
              if (!major) major = titleParts[1].trim();
            }
          }
          
          // 提取学生背景
          let studentBackground = '';
          const backgroundEl = container.querySelector('[class*="background"], [class*="info"], [class*="student"]');
          if (backgroundEl) {
            studentBackground = backgroundEl.textContent?.trim() || '';
          }
          
          // 提取录取年份
          let admissionYear = '';
          const yearMatch = title.match(/(\d{4}年\d{1,2}月)/);
          if (yearMatch) {
            admissionYear = yearMatch[1];
          }
          
          if (title && detailUrl) {
            cases.push({
              id,
              title,
              detailUrl,
              university: university || '未知大学',
              major: major || '未知专业',
              studentBackground: studentBackground || '',
              admissionYear: admissionYear || ''
            });
          }
        } catch (error) {
          console.error('提取案例信息时出错:', error);
        }
      });
      
      return cases;
    });
  }

  /**
   * 滚动加载更多内容
   */
  private async scrollToLoadMore(page: Page): Promise<void> {
    await page.evaluate(() => {
      // 滚动到页面底部
      window.scrollTo({
        top: document.body.scrollHeight,
        behavior: 'smooth'
      });
      
      // 触发滚动事件
      window.dispatchEvent(new Event('scroll'));
      document.dispatchEvent(new Event('scroll'));
    });
    
    // 尝试点击加载更多按钮
    try {
      const loadMoreSelectors = [
        'button:contains("加载更多")',
        'button:contains("更多")',
        '.load-more',
        '.loadmore',
        '[class*="load-more"]',
        '[class*="more"]'
      ];
      
      for (const selector of loadMoreSelectors) {
        try {
          await page.click(selector);
          logger.info('点击了加载更多按钮', { selector }, 'COMPASS_SCRAPER');
          break;
        } catch (e) {
          // 继续尝试下一个选择器
        }
      }
    } catch (error) {
      // 没有找到加载更多按钮，继续
    }
  }

  /**
   * 爬取并存储案例详情
   */
  private async scrapeAndStoreCaseDetails(page: Page, caseList: CaseBasicInfo[]): Promise<void> {
    for (let i = 0; i < caseList.length; i++) {
      const basicInfo = caseList[i];
      
      try {
        logger.info(`处理案例 ${i + 1}/${caseList.length}: ${basicInfo.title}`, undefined, 'COMPASS_SCRAPER');
        
        // 爬取详细信息
        const detailInfo = await this.scrapeCaseDetail(page, basicInfo);
        
        // 存储到数据库
        await this.storeCaseToDatabase(detailInfo);
        
        this.progress.casesProcessed++;
        this.progress.casesStored++;
        
        // 延迟避免过于频繁的请求
        await new Promise(resolve => setTimeout(resolve, this.config.delayBetweenRequests));
        
      } catch (error) {
        logger.error(`处理案例失败: ${basicInfo.title}`, { error }, 'COMPASS_SCRAPER');
        this.progress.errors.push(`案例 ${basicInfo.title}: ${error}`);
        this.progress.casesProcessed++;
      }
    }
  }

  /**
   * 爬取单个案例的详细信息
   */
  private async scrapeCaseDetail(page: Page, basicInfo: CaseBasicInfo): Promise<CaseDetailInfo> {
    await page.goto(basicInfo.detailUrl, { waitUntil: 'networkidle2' });
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const detailInfo = await page.evaluate((basic) => {
      const result: any = { ...basic };
      
      // 提取录取详情
      const extractDetailInfo = () => {
        const detailSection = document.querySelector('[class*="detail"], [class*="info"], .content') || document.body;
        
        // 查找录取详情部分
        const detailElements = detailSection.querySelectorAll('*');
        const detailText = detailSection.textContent || '';
        
        // 提取正确的标题（从详情页面）
        const titleElement = document.querySelector('h1, .title, [class*="title"], .headline, [class*="headline"]');
        if (titleElement && titleElement.textContent) {
          const pageTitle = titleElement.textContent.trim();
          if (pageTitle && pageTitle.length > 10 && pageTitle !== basic.title) {
            result.title = pageTitle;
          }
        }
        
        // 如果没有找到标题元素，尝试从页面标题获取
        if (!result.title || result.title === basic.title) {
          const documentTitle = document.title;
          if (documentTitle && documentTitle.length > 10 && !documentTitle.includes('CompassEdu')) {
            result.title = documentTitle;
          }
        }
        
        // 提取学生姓名
        const nameMatch = detailText.match(/学生姓名[：:\s]*([^\n\r]{1,20})/i) ||
                         detailText.match(/姓名[：:\s]*([^\n\r]{1,20})/i) ||
                         detailText.match(/([A-Z][a-z]+同学)/);
        result.studentName = nameMatch ? nameMatch[1].trim() : '';
        
        // 提取录取学校
        const admissionUnivMatch = detailText.match(/录取学校[：:\s]*([^\n\r]{1,50})/i) ||
                                 detailText.match(/录取院校[：:\s]*([^\n\r]{1,50})/i);
        result.admissionUniversity = admissionUnivMatch ? admissionUnivMatch[1].trim() : basic.university;
        
        // 提取录取专业
        const admissionMajorMatch = detailText.match(/录取专业[：:\s]*([^\n\r]{1,100})/i);
        result.admissionMajor = admissionMajorMatch ? admissionMajorMatch[1].trim() : basic.major;
        
        // 提取毕业学校
        const gradUnivMatch = detailText.match(/毕业学校[：:\s]*([^\n\r]{1,50})/i) ||
                             detailText.match(/本科院校[：:\s]*([^\n\r]{1,50})/i) ||
                             detailText.match(/学校[：:\s]*([^\n\r]{1,50})/i);
        result.graduationUniversity = gradUnivMatch ? gradUnivMatch[1].trim() : '';
        
        // 提取本科专业
        const undergradMajorMatch = detailText.match(/本科专业[：:\s]*([^\n\r]{1,100})/i) ||
                                   detailText.match(/专业[：:\s]*([^\n\r]{1,100})/i);
        result.undergraduateMajor = undergradMajorMatch ? undergradMajorMatch[1].trim() : '';
        
        // 提取基本背景
        const backgroundMatch = detailText.match(/基本背景[：:\s]*([^\n\r]{1,200})/i) ||
                               detailText.match(/背景[：:\s]*([^\n\r]{1,200})/i);
        result.basicBackground = backgroundMatch ? backgroundMatch[1].trim() : basic.studentBackground;
      };
      
      // 提取主要经历
      const extractMainExperiences = () => {
        const experiences: string[] = [];
        const detailText = document.body.textContent || '';
        
        // 查找主要经历部分
        const experienceSection = document.querySelector('[class*="experience"], [class*="经历"]') || document.body;
        
        // 查找编号列表项
        const numberedItems = detailText.match(/\d+\s*[.、]\s*([^\n\r]{10,200})/g);
        if (numberedItems) {
          numberedItems.forEach(item => {
            const cleanItem = item.replace(/^\d+\s*[.、]\s*/, '').trim();
            if (cleanItem.length > 5) {
              experiences.push(cleanItem);
            }
          });
        }
        
        // 如果没有找到编号列表，查找其他经历信息
        if (experiences.length === 0) {
          const experienceKeywords = ['实习', '工作', '项目', '研究', '竞赛', '获奖', '论文', '专利'];
          experienceKeywords.forEach(keyword => {
            const regex = new RegExp(`[^。]*${keyword}[^。]*`, 'g');
            const matches = detailText.match(regex);
            if (matches) {
              matches.forEach(match => {
                const cleanMatch = match.trim();
                if (cleanMatch.length > 10 && cleanMatch.length < 200) {
                  experiences.push(cleanMatch);
                }
              });
            }
          });
        }
        
        result.mainExperiences = experiences.slice(0, 10); // 限制最多10条经历
      };
      
      extractDetailInfo();
      extractMainExperiences();
      
      // 设置元数据
      result.scrapedAt = new Date().toISOString();
      result.sourceUrl = window.location.href;
      
      return result;
    }, basicInfo);
    
    return detailInfo as CaseDetailInfo;
  }

  /**
   * 存储案例到数据库（按照学校->专业->案例的三级结构）
   */
  private async storeCaseToDatabase(caseInfo: CaseDetailInfo): Promise<void> {
    await transaction(async (client) => {
      // 1. 插入或获取大学记录
      let universityResult = await client.query(
        'SELECT id FROM universities WHERE name = $1',
        [caseInfo.admissionUniversity]
      );
      
      let universityId: number;
      if (universityResult.rows.length === 0) {
        const insertUnivResult = await client.query(
          `INSERT INTO universities (name, name_en, country, created_at, updated_at) 
           VALUES ($1, $2, $3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) 
           RETURNING id`,
          [caseInfo.admissionUniversity, '', ''] // 可以后续补充英文名和国家信息
        );
        universityId = insertUnivResult.rows[0].id;
      } else {
        universityId = universityResult.rows[0].id;
      }
      
      // 2. 插入或获取专业记录
      let majorResult = await client.query(
        'SELECT id FROM majors WHERE university_id = $1 AND name = $2',
        [universityId, caseInfo.admissionMajor]
      );
      
      let majorId: number;
      if (majorResult.rows.length === 0) {
        const insertMajorResult = await client.query(
          `INSERT INTO majors (university_id, name, name_en, degree_type, created_at, updated_at) 
           VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) 
           RETURNING id`,
          [universityId, caseInfo.admissionMajor, '', '硕士'] // 默认为硕士学位
        );
        majorId = insertMajorResult.rows[0].id;
      } else {
        majorId = majorResult.rows[0].id;
      }
      
      // 3. 插入案例记录
      await client.query(
        `INSERT INTO admission_cases (
          university_id, major_id, title, case_url, 
          student_university, student_major, basic_background,
          main_experiences, student_name, admission_result,
          admission_year, scraped_at, last_updated, data_quality_score
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
        ON CONFLICT (case_url) DO UPDATE SET
          title = EXCLUDED.title,
          student_university = EXCLUDED.student_university,
          student_major = EXCLUDED.student_major,
          basic_background = EXCLUDED.basic_background,
          main_experiences = EXCLUDED.main_experiences,
          student_name = EXCLUDED.student_name,
          last_updated = CURRENT_TIMESTAMP`,
        [
          universityId,
          majorId,
          caseInfo.title,
          caseInfo.sourceUrl,
          caseInfo.graduationUniversity,
          caseInfo.undergraduateMajor,
          caseInfo.basicBackground,
          JSON.stringify(caseInfo.mainExperiences),
          caseInfo.studentName,
          'offer', // 默认为录取
          caseInfo.admissionYear,
          caseInfo.scrapedAt,
          new Date().toISOString(),
          0.8 // 数据质量评分
        ]
      );
    });
  }

  /**
   * 获取爬取进度
   */
  getProgress(): ScrapingProgress {
    return { ...this.progress };
  }

  /**
   * 清理资源
   */
  private async cleanup(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }
}