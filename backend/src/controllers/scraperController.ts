import { Request, Response } from 'express';
import { CompassEduScraper } from '../utils/compassScraper';
import { Major } from '../models/Major';
import { ScrapingResult, ScrapingProgress } from '../types/compass';

// 全局爬虫实例
let currentScraper: CompassEduScraper | null = null;

/**
 * 开始爬取CompassEdu专业信息
 */
export const startScraping = async (req: Request, res: Response) => {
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
      delayBetweenRequests = 2000,
      scrollDelay = 1000
    } = req.body;

    // 创建爬虫实例
    currentScraper = new CompassEduScraper({
      headless,
      maxRetries,
      delayBetweenRequests,
      scrollDelay
    });

    // 异步开始爬取
    const scrapingPromise = currentScraper.scrapeAllMajors();
    
    // 立即返回响应
    res.json({
      success: true,
      message: '爬虫任务已开始',
      timestamp: new Date().toISOString()
    });

    // 在后台处理爬取结果
    scrapingPromise.then(async (result: ScrapingResult) => {
      try {
        if (result.success && result.data) {
          console.log('开始保存爬取数据到数据库...');
          
          // 批量保存到数据库
          for (const majorData of result.data) {
            try {
              await Major.findOneAndUpdate(
                { id: majorData.id },
                majorData,
                { upsert: true, new: true }
              );
            } catch (saveError) {
              console.error(`保存专业数据失败 (${majorData.title}):`, saveError);
            }
          }
          
          console.log(`数据保存完成，成功保存 ${result.totalScraped} 个专业`);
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
    console.error('启动爬虫失败:', error);
    currentScraper = null;
    
    res.status(500).json({
      success: false,
      message: '启动爬虫失败',
      error: error instanceof Error ? error.message : String(error)
    });
  }
};

/**
 * 获取爬取进度
 */
export const getScrapingProgress = async (req: Request, res: Response) => {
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
 * 停止爬取任务
 */
export const stopScraping = async (req: Request, res: Response) => {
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
      message: '爬虫任务已停止'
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
 * 获取已爬取的专业列表
 */
export const getMajors = async (req: Request, res: Response) => {
  try {
    const {
      page = 1,
      limit = 20,
      university,
      ranking,
      search,
      category,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    // 构建查询条件
    let query: any = {};

    if (university) {
      query.university = new RegExp(university as string, 'i');
    }

    if (category) {
      query['projectInfo.category'] = new RegExp(category as string, 'i');
    }

    if (search) {
      query.$or = [
        { title: new RegExp(search as string, 'i') },
        { university: new RegExp(search as string, 'i') },
        { 'projectInfo.direction': new RegExp(search as string, 'i') }
      ];
    }

    if (ranking) {
      const rankNum = parseInt(ranking as string);
      query.$or = [
        { 'ranking.qs': { $lte: rankNum } },
        { 'ranking.times': { $lte: rankNum } },
        { 'ranking.usNews': { $lte: rankNum } }
      ];
    }

    // 构建排序条件
    const sort: any = {};
    sort[sortBy as string] = sortOrder === 'desc' ? -1 : 1;

    // 执行查询
    const [majors, total] = await Promise.all([
      Major.find(query)
        .sort(sort)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Major.countDocuments(query)
    ]);

    res.json({
      success: true,
      data: majors,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取专业列表失败',
      error: error instanceof Error ? error.message : String(error)
    });
  }
};

/**
 * 根据ID获取专业详情
 */
export const getMajorById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const major = await Major.findOne({ id }).lean();
    
    if (!major) {
      return res.status(404).json({
        success: false,
        message: '专业不存在'
      });
    }

    res.json({
      success: true,
      data: major
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '获取专业详情失败',
      error: error instanceof Error ? error.message : String(error)
    });
  }
};

/**
 * 获取统计信息
 */
export const getStatistics = async (req: Request, res: Response) => {
  try {
    const [
      totalMajors,
      totalUniversities,
      categoriesStats,
      rankingStats
    ] = await Promise.all([
      Major.countDocuments(),
      Major.distinct('university').then(universities => universities.length),
      Major.aggregate([
        { $group: { _id: '$projectInfo.category', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]),
      Major.aggregate([
        { $match: { 'ranking.qs': { $exists: true } } },
        {
          $group: {
            _id: {
              $switch: {
                branches: [
                  { case: { $lte: ['$ranking.qs', 50] }, then: 'Top 50' },
                  { case: { $lte: ['$ranking.qs', 100] }, then: 'Top 51-100' },
                  { case: { $lte: ['$ranking.qs', 200] }, then: 'Top 101-200' }
                ],
                default: 'Top 200+'
              }
            },
            count: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ])
    ]);

    res.json({
      success: true,
      statistics: {
        totalMajors,
        totalUniversities,
        categories: categoriesStats,
        rankings: rankingStats
      }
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
 * 删除所有专业数据
 */
export const clearAllMajors = async (req: Request, res: Response) => {
  try {
    const result = await Major.deleteMany({});
    
    res.json({
      success: true,
      message: `已删除 ${result.deletedCount} 个专业记录`
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '清空数据失败',
      error: error instanceof Error ? error.message : String(error)
    });
  }
};