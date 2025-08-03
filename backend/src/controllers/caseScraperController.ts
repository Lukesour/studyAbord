import { Request, Response } from 'express';
import { CaseScraper } from '../utils/caseScraper';
import { CaseDataService } from '../services/caseDataService';
import { 
  CaseScrapingConfig, 
  CaseScrapingProgress, 
  CaseApiResponse,
  CaseSearchFilters 
} from '../types/case-scraper';
import { logger } from '../utils/logger';

export class CaseScraperController {
  private static activeScraper: CaseScraper | null = null;
  private static caseDataService = new CaseDataService();

  /**
   * 开始案例爬取任务
   */
  static async startScraping(req: Request, res: Response): Promise<void> {
    try {
      // 检查是否已有活跃的爬虫任务
      if (CaseScraperController.activeScraper) {
        res.status(400).json({
          success: false,
          message: '已有爬虫任务正在运行，请先停止当前任务'
        } as CaseApiResponse);
        return;
      }

      // 获取爬虫配置
      const config: Partial<CaseScrapingConfig> = {
        headless: req.body.headless !== false, // 默认为headless模式
        maxCasesToScrape: req.body.maxCases || 1000,
        maxScrollAttempts: req.body.maxScrolls || 500,
        delayBetweenRequests: req.body.delay || 3000,
        enableResourceBlocking: req.body.enableResourceBlocking || false,
        ...req.body.config
      };

      logger.info('开始案例爬取任务', { config }, 'CASE_SCRAPER_CONTROLLER');

      // 创建爬虫任务记录
      const taskId = await CaseScraperController.caseDataService.createScrapingTask(config);

      // 创建爬虫实例
      CaseScraperController.activeScraper = new CaseScraper(config);

      // 异步执行爬取任务
      CaseScraperController.executeScraping(taskId).catch(error => {
        logger.error('爬取任务执行失败', { error, taskId }, 'CASE_SCRAPER_CONTROLLER');
      });

      res.json({
        success: true,
        message: '案例爬取任务已启动',
        data: { taskId }
      } as CaseApiResponse);

    } catch (error) {
      logger.error('启动爬取任务失败', { error }, 'CASE_SCRAPER_CONTROLLER');
      res.status(500).json({
        success: false,
        message: '启动爬取任务失败',
        error: error instanceof Error ? error.message : String(error)
      } as CaseApiResponse);
    }
  }

  /**
   * 执行爬取任务
   */
  private static async executeScraping(taskId: number): Promise<void> {
    try {
      if (!CaseScraperController.activeScraper) {
        throw new Error('爬虫实例不存在');
      }

      logger.info('开始执行案例爬取', { taskId }, 'CASE_SCRAPER_CONTROLLER');

      // 执行爬取
      const result = await CaseScraperController.activeScraper.scrapeAllCases();

      logger.info('案例爬取完成', { 
        taskId, 
        totalScraped: result.totalScraped,
        failedUrls: result.failedUrls.length,
        duration: result.duration 
      }, 'CASE_SCRAPER_CONTROLLER');

      // 保存数据到数据库
      if (result.success && result.data && result.data.length > 0) {
        await CaseScraperController.caseDataService.saveCasesData(result.data, taskId);
        logger.info('案例数据保存完成', { taskId, count: result.data.length }, 'CASE_SCRAPER_CONTROLLER');
      }

      // 清理爬虫实例
      CaseScraperController.activeScraper = null;

    } catch (error) {
      logger.error('执行爬取任务时出错', { error, taskId }, 'CASE_SCRAPER_CONTROLLER');
      
      // 更新任务状态为失败
      try {
        const client = await require('../database/postgres-connection').getPostgresClient();
        await CaseScraperController.caseDataService.updateScrapingTask(client, taskId, {
          status: 'failed',
          errorMessage: error instanceof Error ? error.message : String(error),
          endTime: new Date()
        });
        client.release();
      } catch (updateError) {
        logger.error('更新任务状态失败', { updateError, taskId }, 'CASE_SCRAPER_CONTROLLER');
      }

      // 清理爬虫实例
      CaseScraperController.activeScraper = null;
    }
  }

  /**
   * 停止爬取任务
   */
  static async stopScraping(req: Request, res: Response): Promise<void> {
    try {
      if (!CaseScraperController.activeScraper) {
        res.status(400).json({
          success: false,
          message: '当前没有运行中的爬虫任务'
        } as CaseApiResponse);
        return;
      }

      logger.info('停止案例爬取任务', undefined, 'CASE_SCRAPER_CONTROLLER');

      // 停止爬虫
      await CaseScraperController.activeScraper.stop();
      CaseScraperController.activeScraper = null;

      res.json({
        success: true,
        message: '爬取任务已停止'
      } as CaseApiResponse);

    } catch (error) {
      logger.error('停止爬取任务失败', { error }, 'CASE_SCRAPER_CONTROLLER');
      res.status(500).json({
        success: false,
        message: '停止爬取任务失败',
        error: error instanceof Error ? error.message : String(error)
      } as CaseApiResponse);
    }
  }

  /**
   * 获取爬取进度
   */
  static async getProgress(req: Request, res: Response): Promise<void> {
    try {
      if (!CaseScraperController.activeScraper) {
        res.json({
          success: true,
          data: {
            status: 'idle',
            message: '当前没有运行中的爬虫任务'
          }
        } as CaseApiResponse<{ status: string; message: string }>);
        return;
      }

      const progress = CaseScraperController.activeScraper.getProgress();
      
      res.json({
        success: true,
        data: progress
      } as CaseApiResponse<CaseScrapingProgress>);

    } catch (error) {
      logger.error('获取爬取进度失败', { error }, 'CASE_SCRAPER_CONTROLLER');
      res.status(500).json({
        success: false,
        message: '获取爬取进度失败',
        error: error instanceof Error ? error.message : String(error)
      } as CaseApiResponse);
    }
  }

  /**
   * 搜索案例
   */
  static async searchCases(req: Request, res: Response): Promise<void> {
    try {
      const {
        keywords,
        universities,
        majors,
        countries,
        admissionResult,
        gpaMin,
        gpaMax,
        admissionYear,
        studentDegree,
        page = 1,
        pageSize = 20
      } = req.query;

      const filters: CaseSearchFilters = {
        keywords: keywords as string,
        universities: universities ? (Array.isArray(universities) ? universities.map(Number) : [Number(universities)]) : undefined,
        majors: majors ? (Array.isArray(majors) ? majors.map(Number) : [Number(majors)]) : undefined,
        countries: countries ? (Array.isArray(countries) ? countries as string[] : [countries as string]) : undefined,
        admissionResult: admissionResult as 'offer' | 'reject' | 'waitlist',
        gpaMin: gpaMin ? Number(gpaMin) : undefined,
        gpaMax: gpaMax ? Number(gpaMax) : undefined,
        admissionYear: admissionYear as string,
        studentDegree: studentDegree as string
      };

      const result = await CaseScraperController.caseDataService.searchCases(
        filters,
        Number(page),
        Number(pageSize)
      );

      res.json({
        success: true,
        data: result.cases,
        pagination: result.pagination
      } as CaseApiResponse);

    } catch (error) {
      logger.error('搜索案例失败', { error }, 'CASE_SCRAPER_CONTROLLER');
      res.status(500).json({
        success: false,
        message: '搜索案例失败',
        error: error instanceof Error ? error.message : String(error)
      } as CaseApiResponse);
    }
  }

  /**
   * 获取案例统计信息
   */
  static async getStatistics(req: Request, res: Response): Promise<void> {
    try {
      const statistics = await CaseScraperController.caseDataService.getCaseStatistics();

      res.json({
        success: true,
        data: statistics
      } as CaseApiResponse);

    } catch (error) {
      logger.error('获取案例统计失败', { error }, 'CASE_SCRAPER_CONTROLLER');
      res.status(500).json({
        success: false,
        message: '获取案例统计失败',
        error: error instanceof Error ? error.message : String(error)
      } as CaseApiResponse);
    }
  }

  /**
   * 获取案例详情
   */
  static async getCaseDetail(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await require('../database/postgres-connection').query(`
        SELECT 
          ac.*,
          u.name as university_name,
          u.name_en as university_name_en,
          u.logo_url as university_logo,
          u.country,
          u.qs_ranking,
          m.name as major_name,
          m.name_en as major_name_en,
          m.degree_type,
          m.category as major_category,
          ARRAY_AGG(DISTINCT ct.tag_name) as tags
        FROM admission_cases ac
        JOIN universities u ON ac.university_id = u.id
        JOIN majors m ON ac.major_id = m.id
        LEFT JOIN case_tags ct ON ac.id = ct.case_id
        WHERE ac.id = $1
        GROUP BY ac.id, u.id, m.id
      `, [id]);

      if (result.rows.length === 0) {
        res.status(404).json({
          success: false,
          message: '案例不存在'
        } as CaseApiResponse);
        return;
      }

      res.json({
        success: true,
        data: result.rows[0]
      } as CaseApiResponse);

    } catch (error) {
      logger.error('获取案例详情失败', { error }, 'CASE_SCRAPER_CONTROLLER');
      res.status(500).json({
        success: false,
        message: '获取案例详情失败',
        error: error instanceof Error ? error.message : String(error)
      } as CaseApiResponse);
    }
  }

  /**
   * 获取大学列表
   */
  static async getUniversities(req: Request, res: Response): Promise<void> {
    try {
      const result = await require('../database/postgres-connection').query(`
        SELECT 
          u.id, u.name, u.name_en, u.logo_url, u.country, u.qs_ranking,
          COUNT(ac.id) as case_count
        FROM universities u
        LEFT JOIN admission_cases ac ON u.id = ac.university_id
        GROUP BY u.id
        ORDER BY case_count DESC, u.qs_ranking ASC
      `);

      res.json({
        success: true,
        data: result.rows
      } as CaseApiResponse);

    } catch (error) {
      logger.error('获取大学列表失败', { error }, 'CASE_SCRAPER_CONTROLLER');
      res.status(500).json({
        success: false,
        message: '获取大学列表失败',
        error: error instanceof Error ? error.message : String(error)
      } as CaseApiResponse);
    }
  }

  /**
   * 获取专业列表
   */
  static async getMajors(req: Request, res: Response): Promise<void> {
    try {
      const { universityId } = req.query;

      let query = `
        SELECT 
          m.id, m.name, m.name_en, m.degree_type, m.category,
          u.name as university_name,
          COUNT(ac.id) as case_count
        FROM majors m
        JOIN universities u ON m.university_id = u.id
        LEFT JOIN admission_cases ac ON m.id = ac.major_id
      `;

      const params = [];
      if (universityId) {
        query += ' WHERE m.university_id = $1';
        params.push(universityId);
      }

      query += ' GROUP BY m.id, u.id ORDER BY case_count DESC';

      const result = await require('../database/postgres-connection').query(query, params);

      res.json({
        success: true,
        data: result.rows
      } as CaseApiResponse);

    } catch (error) {
      logger.error('获取专业列表失败', { error }, 'CASE_SCRAPER_CONTROLLER');
      res.status(500).json({
        success: false,
        message: '获取专业列表失败',
        error: error instanceof Error ? error.message : String(error)
      } as CaseApiResponse);
    }
  }

  /**
   * 测试数据库连接
   */
  static async testDatabase(req: Request, res: Response): Promise<void> {
    try {
      const { checkPostgresConnection } = require('../database/postgres-connection');
      const isConnected = await checkPostgresConnection();

      res.json({
        success: true,
        data: {
          connected: isConnected,
          message: isConnected ? '数据库连接正常' : '数据库连接失败'
        }
      } as CaseApiResponse);

    } catch (error) {
      logger.error('测试数据库连接失败', { error }, 'CASE_SCRAPER_CONTROLLER');
      res.status(500).json({
        success: false,
        message: '测试数据库连接失败',
        error: error instanceof Error ? error.message : String(error)
      } as CaseApiResponse);
    }
  }

  /**
   * 初始化数据库表
   */
  static async initializeDatabase(req: Request, res: Response): Promise<void> {
    try {
      const { initializeTables } = require('../database/postgres-connection');
      await initializeTables();

      res.json({
        success: true,
        message: '数据库表初始化成功'
      } as CaseApiResponse);

    } catch (error) {
      logger.error('初始化数据库表失败', { error }, 'CASE_SCRAPER_CONTROLLER');
      res.status(500).json({
        success: false,
        message: '初始化数据库表失败',
        error: error instanceof Error ? error.message : String(error)
      } as CaseApiResponse);
    }
  }
}