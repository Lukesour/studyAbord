import express from 'express';
import {
  startScraping,
  getScrapingProgress,
  stopScraping,
  getMajors,
  getMajorById,
  getStatistics,
  clearAllMajors
} from '../controllers/scraperController';

const router = express.Router();

// 爬虫控制路由
router.post('/start', startScraping);
router.get('/progress', getScrapingProgress);
router.post('/stop', stopScraping);

// 数据查询路由
router.get('/majors', getMajors);
router.get('/majors/:id', getMajorById);
router.get('/statistics', getStatistics);

// 数据管理路由
router.delete('/majors', clearAllMajors);

export default router;