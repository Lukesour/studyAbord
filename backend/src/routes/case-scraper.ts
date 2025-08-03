import express from 'express';
import { CaseScraperController } from '../controllers/caseScraperController';

const router = express.Router();

/**
 * 案例爬虫相关路由
 */

// 爬虫控制
router.post('/start', CaseScraperController.startScraping);
router.post('/stop', CaseScraperController.stopScraping);
router.get('/progress', CaseScraperController.getProgress);

// 案例数据查询
router.get('/cases/search', CaseScraperController.searchCases);
router.get('/cases/statistics', CaseScraperController.getStatistics);
router.get('/cases/:id', CaseScraperController.getCaseDetail);

// 基础数据
router.get('/universities', CaseScraperController.getUniversities);
router.get('/majors', CaseScraperController.getMajors);

// 数据库管理
router.get('/database/test', CaseScraperController.testDatabase);
router.post('/database/init', CaseScraperController.initializeDatabase);

export default router;