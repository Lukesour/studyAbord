#!/usr/bin/env ts-node

/**
 * 测试分批爬取功能 - 只处理少量专业进行验证
 */

import { BatchCompassScraper } from '../utils/batchCompassScraper';
import { connectDB } from '../database/connection';

async function testBatchScraper() {
  console.log('🧪 开始测试分批爬取功能...');
  
  try {
    // 连接数据库
    console.log('📊 连接MongoDB数据库...');
    await connectDB();
    console.log('✅ 数据库连接成功');

    // 创建测试用的分批爬虫
    const scraper = new BatchCompassScraper({
      batchSize: 5, // 小批次用于测试
      headless: false, // 显示浏览器以便观察
      saveToDB: true,
      delayBetweenRequests: 2000, // 稍快一些用于测试
      scrollDelay: 1500,
      maxRetries: 2,
      pageTimeout: 60000
    });

    console.log('📋 测试配置:');
    console.log('   - 批次大小: 5 个专业/批');
    console.log('   - 显示浏览器: 是');
    console.log('   - 保存到数据库: 是');
    console.log('   - 请求延迟: 2000ms');

    // 开始测试
    console.log('\n🔄 开始测试分批爬取...');
    const startTime = Date.now();
    
    const result = await scraper.scrapeInBatches();
    
    const duration = Date.now() - startTime;
    
    // 输出测试结果
    console.log('\n' + '='.repeat(50));
    console.log('🧪 测试结果');
    console.log('='.repeat(50));
    
    if (result.success) {
      console.log(`✅ 测试状态: 成功`);
      console.log(`📈 处理专业数: ${result.totalScraped}`);
      console.log(`⏱️  耗时: ${Math.round(duration / 1000)}秒`);
      
      const progress = scraper.getProgress();
      console.log(`💾 保存到数据库: ${progress.totalSaved} 个专业`);
      console.log(`🔢 总批次数: ${progress.totalBatches}`);
      console.log(`❌ 错误数: ${progress.errors.length}`);
      
      if (progress.errors.length > 0) {
        console.log('\n⚠️  错误详情:');
        progress.errors.forEach((error, index) => {
          console.log(`   ${index + 1}. ${error}`);
        });
      }
      
      // 显示处理的专业样例
      if (result.data && result.data.length > 0) {
        console.log('\n📋 处理的专业样例:');
        result.data.slice(0, 3).forEach((major, index) => {
          console.log(`   ${index + 1}. ${major.title} - ${major.university}`);
        });
      }
      
    } else {
      console.log(`❌ 测试状态: 失败`);
      console.log(`💥 错误: ${result.error}`);
    }
    
    console.log('\n🎉 测试完成!');
    
  } catch (error) {
    console.error('💥 测试失败:', error);
  }
}

// 运行测试
if (require.main === module) {
  testBatchScraper().catch(console.error);
}

export { testBatchScraper };