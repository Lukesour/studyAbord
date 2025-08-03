#!/usr/bin/env npx ts-node

/**
 * 批量案例爬虫基础测试脚本
 * 用于验证批量爬虫的基本功能
 */

import { BatchCaseScraper } from '../utils/batchCaseScraper';
import { initPostgresPool, initializeTables, checkPostgresConnection } from '../database/postgres-connection';

async function testBatchScraper() {
  console.log('🧪 开始批量案例爬虫基础测试...\n');

  try {
    // 1. 测试数据库连接
    console.log('1️⃣ 测试数据库连接...');
    initPostgresPool();
    const dbConnected = await checkPostgresConnection();
    
    if (dbConnected) {
      console.log('✅ 数据库连接成功');
      await initializeTables();
      console.log('✅ 数据库表初始化完成');
    } else {
      console.log('❌ 数据库连接失败，将跳过数据库保存测试');
    }

    // 2. 创建批量爬虫实例
    console.log('\n2️⃣ 创建批量爬虫实例...');
    const scraper = new BatchCaseScraper({
      headless: false, // 显示浏览器便于观察
      batchSize: 5,    // 小批次用于测试
      delayBetweenRequests: 2000,
      maxScrollAttempts: 20,
      saveToDatabase: dbConnected,
      maxTotalCases: 10 // 限制总案例数用于测试
    });
    console.log('✅ 批量爬虫实例创建成功');

    // 3. 测试进度监控
    console.log('\n3️⃣ 启动进度监控...');
    const progressInterval = setInterval(() => {
      const progress = scraper.getProgress();
      console.log(`📊 进度: 批次 ${progress.currentBatch}/${progress.totalBatches}, 案例 ${progress.scrapedCases}/${progress.totalCases}, 状态: ${progress.status}`);
      
      if (progress.currentCase) {
        console.log(`   当前处理: ${progress.currentCase}`);
      }
      
      if (progress.lastBatchResult) {
        const batch = progress.lastBatchResult;
        console.log(`   上批结果: 成功 ${batch.successCount}, 失败 ${batch.failureCount}`);
      }
    }, 5000);

    // 4. 开始爬取测试
    console.log('\n4️⃣ 开始批量爬取测试...');
    const startTime = Date.now();
    
    const result = await scraper.scrapeAllCasesInBatches();
    
    clearInterval(progressInterval);
    
    const duration = Date.now() - startTime;
    
    // 5. 输出测试结果
    console.log('\n🎉 测试完成!');
    console.log('📊 测试结果:');
    console.log(`   成功: ${result.success ? '✅' : '❌'}`);
    console.log(`   总耗时: ${Math.round(duration / 1000)} 秒`);
    console.log(`   成功爬取: ${result.totalScraped} 个案例`);
    console.log(`   失败: ${result.failedUrls.length} 个案例`);
    
    if (result.statistics) {
      console.log(`   发现大学: ${result.statistics.universitiesFound} 所`);
      console.log(`   发现专业: ${result.statistics.majorsFound} 个`);
      console.log(`   录取案例: ${result.statistics.offerCases} 个`);
    }

    if (result.error) {
      console.log(`   错误信息: ${result.error}`);
    }

    // 6. 验证数据库数据（如果启用了数据库保存）
    if (dbConnected && result.totalScraped > 0) {
      console.log('\n6️⃣ 验证数据库数据...');
      
      try {
        const { query } = await import('../database/postgres-connection');
        
        // 检查大学数据
        const universitiesResult = await query('SELECT COUNT(*) as count FROM universities');
        console.log(`   大学表记录数: ${universitiesResult.rows[0].count}`);
        
        // 检查专业数据
        const majorsResult = await query('SELECT COUNT(*) as count FROM majors');
        console.log(`   专业表记录数: ${majorsResult.rows[0].count}`);
        
        // 检查案例数据
        const casesResult = await query('SELECT COUNT(*) as count FROM admission_cases');
        console.log(`   案例表记录数: ${casesResult.rows[0].count}`);
        
        // 检查关联关系
        const relationResult = await query(`
          SELECT u.name as university, m.name as major, COUNT(c.id) as case_count
          FROM universities u
          JOIN majors m ON u.id = m.university_id
          JOIN admission_cases c ON m.id = c.major_id
          GROUP BY u.name, m.name
          ORDER BY case_count DESC
          LIMIT 5
        `);
        
        console.log('   前5个大学-专业案例统计:');
        relationResult.rows.forEach((row: any, index: number) => {
          console.log(`     ${index + 1}. ${row.university} - ${row.major}: ${row.case_count} 个案例`);
        });
        
        console.log('✅ 数据库验证完成');
      } catch (dbError) {
        console.log(`❌ 数据库验证失败: ${dbError}`);
      }
    }

    console.log('\n✅ 所有测试完成!');
    
    if (result.success && result.totalScraped > 0) {
      console.log('🎯 批量爬虫功能正常，可以开始正式爬取任务。');
    } else {
      console.log('⚠️  测试中发现问题，请检查日志并修复后再试。');
    }

  } catch (error) {
    console.error('\n💥 测试过程中出现错误:', error);
    
    if (error instanceof Error) {
      console.error('错误堆栈:', error.stack);
    }
    
    process.exit(1);
  }
}

// 运行测试
testBatchScraper().catch(error => {
  console.error('💥 测试启动失败:', error);
  process.exit(1);
});