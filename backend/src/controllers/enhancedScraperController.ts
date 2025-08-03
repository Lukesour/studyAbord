import { Request, Response } from 'express';
import { EnhancedCompassScraper } from '../utils/enhancedCompassScraper';
import { universityDataService } from '../services/universityDataService';
import { ScrapingResult, ScrapingProgress } from '../types/compass';

// 全局爬虫实例
let currentScraper: EnhancedCompassScraper | null = null;

/**
 * 开始增强版爬取任务
 */
export const startEnhancedScraping = async (req: Request, res: Response) => {
  try {
    // 检查是否已有爬虫在运行
    if (currentScraper) {
      return res.status(400).json({
        success: false,
        message: '已有爬虫任务在运行中'
      });
    }

    // 获取配置参数
    const {
      headless = false,
      maxRetries = 3,
      delayBetweenRequests = 3000,
      scrollDelay = 2000,
      enableResourceBlocking = false
    } = req.body;

    // 创建增强版爬虫实例
    currentScraper = new EnhancedCompassScraper({
      headless,
      maxRetries,
      delayBetweenRequests,
      scrollDelay,
      enableResourceBlocking
    });

    // 异步开始爬取
    const scrapingPromise = currentScraper.scrapeAllMajors();
    
    // 立即返回响应
    res.json({
      success: true,
      message: '增强版爬虫任务已开始',
      timestamp: new Date().toISOString(),
      config: {
        headless,
        maxRetries,
        delayBetweenRequests,
        scrollDelay
      }
    });

    // 在后台处理爬取结果
    scrapingPromise.then(async (result: ScrapingResult) => {
      try {
        if (result.success && result.data && result.data.length > 0) {
          console.log('开始保存爬取数据到数据库...');
          
          // 使用新的数据服务按大学分组保存数据
          const saveResult = await universityDataService.saveMajorsBatch(result.data);
          
          console.log('数据保存完成:', {
            成功保存专业数: saveResult.successCount,
            失败数: saveResult.failedCount,
            涉及大学数: saveResult.universities.length,
            大学列表: saveResult.universities
          });

          if (saveResult.errors.length > 0) {
            console.error('保存过程中的错误:', saveResult.errors);
          }

          // 重建大学统计信息
          await universityDataService.rebuildUniversityStats();
          
        } else {
          console.warn('爬取结果为空或失败:', result);
        }
      } catch (error) {
        console.error('保存数据时出错:', error);
      } finally {
        // 清理爬虫实例
        currentScraper = null;
      }
    }).catch((error) => {
      console.error('爬取任务失败:', error);
      currentScraper = null;
    });

  } catch (error) {
    console.error('启动增强版爬虫失败:', error);
    currentScraper = null;
    
    res.status(500).json({
      success: false,
      message: '启动增强版爬虫失败',
      error: error instanceof Error ? error.message : String(error)
    });
  }
};

/**
 * 获取增强版爬取进度
 */
export const getEnhancedScrapingProgress = async (req: Request, res: Response) => {
  try {
    if (!currentScraper) {
      return res.json({
        success: true,
        progress: {
          totalMajors: 0,
          scrapedMajors: 0,
          status: 'idle',
          errors: []
        }
      });
    }

    const progress = currentScraper.getProgress();
    
    res.json({
      success: true,
      progress
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取进度失败',
      error: error instanceof Error ? error.message : String(error)
    });
  }
};

/**
 * 停止增强版爬取任务
 */
export const stopEnhancedScraping = async (req: Request, res: Response) => {
  try {
    if (!currentScraper) {
      return res.status(400).json({
        success: false,
        message: '没有正在运行的爬虫任务'
      });
    }

    await currentScraper.stop();
    currentScraper = null;

    res.json({
      success: true,
      message: '增强版爬虫任务已停止'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '停止爬虫失败',
      error: error instanceof Error ? error.message : String(error)
    });
  }
};

/**
 * 获取大学列表及统计信息
 */
export const getUniversities = async (req: Request, res: Response) => {
  try {
    const {
      page = 1,
      limit = 20,
      country,
      minMajors = 0,
      sortBy = 'majorCount',
      sortOrder = 'desc',
      search
    } = req.query;

    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const minMajorsNum = parseInt(minMajors as string);

    const result = await universityDataService.getUniversitiesWithStats({
      page: pageNum,
      limit: limitNum,
      country: country as string,
      minMajors: minMajorsNum,
      sortBy: sortBy as 'name' | 'majorCount' | 'ranking',
      sortOrder: sortOrder as 'asc' | 'desc'
    });

    res.json({
      success: true,
      data: result.universities,
      pagination: result.pagination
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取大学列表失败',
      error: error instanceof Error ? error.message : String(error)
    });
  }
};

/**
 * 获取特定大学的专业列表
 */
export const getUniversityMajors = async (req: Request, res: Response) => {
  try {
    const { universityId } = req.params;
    const {
      page = 1,
      limit = 20,
      category,
      search
    } = req.query;

    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);

    const result = await universityDataService.getUniversityMajors(universityId, {
      page: pageNum,
      limit: limitNum,
      category: category as string,
      search: search as string
    });

    res.json({
      success: true,
      university: result.university,
      majors: result.majors,
      pagination: result.pagination
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取大学专业列表失败',
      error: error instanceof Error ? error.message : String(error)
    });
  }
};

/**
 * 获取数据统计信息
 */
export const getDataStatistics = async (req: Request, res: Response) => {
  try {
    const statistics = await universityDataService.getDataStatistics();

    res.json({
      success: true,
      statistics
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取统计信息失败',
      error: error instanceof Error ? error.message : String(error)
    });
  }
};

/**
 * 清空所有数据
 */
export const clearAllData = async (req: Request, res: Response) => {
  try {
    const result = await universityDataService.clearAllData();
    
    res.json({
      success: true,
      message: `已清空所有数据`,
      deletedCounts: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '清空数据失败',
      error: error instanceof Error ? error.message : String(error)
    });
  }
};

/**
 * 重建大学统计信息
 */
export const rebuildStats = async (req: Request, res: Response) => {
  try {
    const updatedCount = await universityDataService.rebuildUniversityStats();
    
    res.json({
      success: true,
      message: `已重建 ${updatedCount} 所大学的统计信息`
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '重建统计信息失败',
      error: error instanceof Error ? error.message : String(error)
    });
  }
};

/**
 * 测试单个专业页面爬取
 */
export const testSingleMajor = async (req: Request, res: Response) => {
  try {
    const { url } = req.body;
    
    if (!url) {
      return res.status(400).json({
        success: false,
        message: '请提供专业详情页URL'
      });
    }

    // 创建临时爬虫实例进行测试
    const testScraper = new EnhancedCompassScraper({
      headless: false,
      maxRetries: 2,
      delayBetweenRequests: 1000
    });

    try {
      // 这里需要实现单个专业测试的逻辑
      // 暂时返回成功响应
      res.json({
        success: true,
        message: '单个专业测试功能开发中',
        url
      });
    } finally {
      await testScraper.stop();
    }

  } catch (error) {
    res.status(500).json({
      success: false,
      message: '测试单个专业失败',
      error: error instanceof Error ? error.message : String(error)
    });
  }
};