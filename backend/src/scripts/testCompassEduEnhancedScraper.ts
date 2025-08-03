#!/usr/bin/env ts-node

import { CompassEduEnhancedScraper } from '../utils/compassEduEnhancedScraper';
import { initPostgresPool, initializeTables, query } from '../database/postgres-connection';
import { logger } from '../utils/logger';

/**
 * CompassEdu Enhanced Scraper Test
 * 测试增强型CompassEdu案例爬虫的功能
 */

async function testDatabaseConnection() {
  logger.info('测试数据库连接...', undefined, 'SCRAPER_TEST');
  
  try {
    initPostgresPool();
    await initializeTables();
    
    // 测试查询
    const result = await query('SELECT 1 as test');
    logger.info('数据库连接成功', { result: result.rows }, 'SCRAPER_TEST');
    
    // 检查表结构
    const tablesResult = await query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('universities', 'majors', 'admission_cases')
    `);
    
    logger.info('数据库表检查', { tables: tablesResult.rows }, 'SCRAPER_TEST');
    
    return true;
  } catch (error) {
    logger.error('数据库连接失败', { error }, 'SCRAPER_TEST');
    return false;
  }
}

async function testScraperBasicFunctionality() {
  logger.info('测试爬虫基本功能...', undefined, 'SCRAPER_TEST');
  
  try {
    const scraper = new CompassEduEnhancedScraper({
      headless: false, // 显示浏览器便于调试
      maxCases: 10,    // 只爬取10个案例进行测试
      scrollDelay: 2000,
      maxScrollAttempts: 5,
      delayBetweenRequests: 1000
    });
    
    // 监控进度
    const progressInterval = setInterval(() => {
      const progress = scraper.getProgress();
      logger.info('测试进度', {
        status: progress.currentStatus,
        totalFound: progress.totalCasesFound,
        processed: progress.casesProcessed,
        stored: progress.casesStored,
        errors: progress.errors.length
      }, 'SCRAPER_TEST');
    }, 5000);
    
    // 开始测试爬取
    await scraper.scrapeAllCases();
    
    clearInterval(progressInterval);
    
    const finalProgress = scraper.getProgress();
    logger.info('测试完成', {
      totalFound: finalProgress.totalCasesFound,
      processed: finalProgress.casesProcessed,
      stored: finalProgress.casesStored,
      errors: finalProgress.errors.length,
      successRate: finalProgress.casesProcessed > 0 ? 
        (finalProgress.casesStored / finalProgress.casesProcessed * 100).toFixed(2) + '%' : '0%'
    }, 'SCRAPER_TEST');
    
    return finalProgress.casesStored > 0;
    
  } catch (error) {
    logger.error('爬虫测试失败', { error }, 'SCRAPER_TEST');
    return false;
  }
}

async function testDatabaseData() {
  logger.info('测试数据库数据...', undefined, 'SCRAPER_TEST');
  
  try {
    // 检查大学数据
    const universitiesResult = await query('SELECT COUNT(*) as count FROM universities');
    const universitiesCount = universitiesResult.rows[0].count;
    
    // 检查专业数据
    const majorsResult = await query('SELECT COUNT(*) as count FROM majors');
    const majorsCount = majorsResult.rows[0].count;
    
    // 检查案例数据
    const casesResult = await query('SELECT COUNT(*) as count FROM admission_cases');
    const casesCount = casesResult.rows[0].count;
    
    logger.info('数据库数据统计', {
      universities: universitiesCount,
      majors: majorsCount,
      cases: casesCount
    }, 'SCRAPER_TEST');
    
    // 查看一些示例数据
    const sampleCases = await query(`
      SELECT 
        u.name as university_name,
        m.name as major_name,
        ac.title,
        ac.student_name,
        ac.basic_background,
        ac.main_experiences
      FROM admission_cases ac
      JOIN universities u ON ac.university_id = u.id
      JOIN majors m ON ac.major_id = m.id
      LIMIT 3
    `);
    
    logger.info('示例案例数据', { samples: sampleCases.rows }, 'SCRAPER_TEST');
    
    return casesCount > 0;
    
  } catch (error) {
    logger.error('数据库数据检查失败', { error }, 'SCRAPER_TEST');
    return false;
  }
}

async function testHierarchicalStructure() {
  logger.info('测试层级结构...', undefined, 'SCRAPER_TEST');
  
  try {
    // 检查层级结构：大学 -> 专业 -> 案例
    const hierarchyResult = await query(`
      SELECT 
        u.name as university,
        COUNT(DISTINCT m.id) as major_count,
        COUNT(ac.id) as case_count
      FROM universities u
      LEFT JOIN majors m ON u.id = m.university_id
      LEFT JOIN admission_cases ac ON m.id = ac.major_id
      GROUP BY u.id, u.name
      ORDER BY case_count DESC
      LIMIT 5
    `);
    
    logger.info('层级结构统计', { hierarchy: hierarchyResult.rows }, 'SCRAPER_TEST');
    
    // 检查是否有孤立的数据
    const orphanMajors = await query(`
      SELECT COUNT(*) as count 
      FROM majors m 
      LEFT JOIN admission_cases ac ON m.id = ac.major_id 
      WHERE ac.id IS NULL
    `);
    
    const orphanUniversities = await query(`
      SELECT COUNT(*) as count 
      FROM universities u 
      LEFT JOIN majors m ON u.id = m.university_id 
      WHERE m.id IS NULL
    `);
    
    logger.info('数据完整性检查', {
      orphanMajors: orphanMajors.rows[0].count,
      orphanUniversities: orphanUniversities.rows[0].count
    }, 'SCRAPER_TEST');
    
    return true;
    
  } catch (error) {
    logger.error('层级结构测试失败', { error }, 'SCRAPER_TEST');
    return false;
  }
}

async function main() {
  logger.info('开始CompassEdu增强型爬虫测试', undefined, 'SCRAPER_TEST');
  
  const tests = [
    { name: '数据库连接测试', fn: testDatabaseConnection },
    { name: '爬虫基本功能测试', fn: testScraperBasicFunctionality },
    { name: '数据库数据测试', fn: testDatabaseData },
    { name: '层级结构测试', fn: testHierarchicalStructure }
  ];
  
  const results: { [key: string]: boolean } = {};
  
  for (const test of tests) {
    logger.info(`开始执行: ${test.name}`, undefined, 'SCRAPER_TEST');
    
    try {
      const result = await test.fn();
      results[test.name] = result;
      
      if (result) {
        logger.info(`✅ ${test.name} 通过`, undefined, 'SCRAPER_TEST');
      } else {
        logger.warn(`❌ ${test.name} 失败`, undefined, 'SCRAPER_TEST');
      }
    } catch (error) {
      logger.error(`💥 ${test.name} 异常`, { error }, 'SCRAPER_TEST');
      results[test.name] = false;
    }
    
    // 测试间隔
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
  
  // 输出测试总结
  const passedTests = Object.values(results).filter(r => r).length;
  const totalTests = Object.keys(results).length;
  
  logger.info('测试总结', {
    passed: passedTests,
    total: totalTests,
    success: passedTests === totalTests,
    results
  }, 'SCRAPER_TEST');
  
  if (passedTests === totalTests) {
    logger.info('🎉 所有测试通过！爬虫可以正常使用', undefined, 'SCRAPER_TEST');
    process.exit(0);
  } else {
    logger.warn('⚠️  部分测试失败，请检查配置和网络连接', undefined, 'SCRAPER_TEST');
    process.exit(1);
  }
}

if (require.main === module) {
  main().catch(error => {
    logger.error('测试运行异常', { error }, 'SCRAPER_TEST');
    process.exit(1);
  });
}