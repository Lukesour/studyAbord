#!/usr/bin/env ts-node

/**
 * 测试无限滚动爬虫的脚本
 * 专门用于测试 CompassEdu 网站的动态加载功能
 */

import { EnhancedCompassScraper } from './src/utils/enhancedCompassScraper';
import { logger } from './src/utils/logger';

async function testInfiniteScrollScraper() {
  console.log('🚀 开始测试无限滚动爬虫...');
  
  const scraper = new EnhancedCompassScraper({
    headless: false, // 设置为 false 以便观察滚动过程
    maxRetries: 3,
    delayBetweenRequests: 2000,
    scrollDelay: 4000,
    pageTimeout: 120000
  });

  try {
    const startTime = Date.now();
    
    // 执行爬取
    const result = await scraper.scrapeAllMajors();
    
    const endTime = Date.now();
    const duration = Math.round((endTime - startTime) / 1000);
    
    console.log('\n📊 爬取结果统计:');
    console.log(`✅ 成功: ${result.success}`);
    console.log(`📚 总专业数: ${result.totalScraped}`);
    console.log(`❌ 失败数: ${result.failedUrls.length}`);
    console.log(`⏱️ 总耗时: ${duration} 秒`);
    
    if (result.data && result.data.length > 0) {
      console.log('\n🎯 前5个专业示例:');
      result.data.slice(0, 5).forEach((major, index) => {
        console.log(`${index + 1}. ${major.title} - ${major.university}`);
      });
      
      // 按大学分组统计
      const universityStats = result.data.reduce((acc: any, major) => {
        const uni = major.university || '未知大学';
        acc[uni] = (acc[uni] || 0) + 1;
        return acc;
      }, {});
      
      console.log('\n🏫 大学专业数量统计:');
      Object.entries(universityStats)
        .sort(([,a], [,b]) => (b as number) - (a as number))
        .slice(0, 10)
        .forEach(([university, count]) => {
          console.log(`${university}: ${count} 个专业`);
        });
    }
    
    if (result.failedUrls.length > 0) {
      console.log('\n❌ 失败的URL:');
      result.failedUrls.slice(0, 5).forEach(url => {
        console.log(`- ${url}`);
      });
    }
    
    // 获取最终进度
    const progress = scraper.getProgress();
    console.log('\n📈 最终进度:');
    console.log(`状态: ${progress.status}`);
    console.log(`错误数: ${progress.errors.length}`);
    
    if (progress.errors.length > 0) {
      console.log('\n⚠️ 错误信息:');
      progress.errors.slice(0, 3).forEach(error => {
        console.log(`- ${error}`);
      });
    }
    
  } catch (error) {
    console.error('❌ 测试过程中出现错误:', error);
  } finally {
    // 确保爬虫停止
    await scraper.stop();
  }
}

// 运行测试
if (require.main === module) {
  testInfiniteScrollScraper()
    .then(() => {
      console.log('\n✅ 测试完成');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ 测试失败:', error);
      process.exit(1);
    });
}

export { testInfiniteScrollScraper };