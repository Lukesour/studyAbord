import express from 'express';
import {
  startEnhancedScraping,
  getEnhancedScrapingProgress,
  stopEnhancedScraping,
  getUniversities,
  getUniversityMajors,
  getDataStatistics,
  clearAllData,
  rebuildStats,
  testSingleMajor
} from '../controllers/enhancedScraperController';

const router = express.Router();

// 爬虫控制相关路由
router.post('/start', startEnhancedScraping);
router.get('/progress', getEnhancedScrapingProgress);
router.post('/stop', stopEnhancedScraping);
router.post('/test-single', testSingleMajor);

// 数据查询相关路由
router.get('/universities', getUniversities);
router.get('/universities/:universityId/majors', getUniversityMajors);
router.get('/statistics', getDataStatistics);

// 数据管理相关路由
router.delete('/clear-all', clearAllData);
router.post('/rebuild-stats', rebuildStats);

export default router;