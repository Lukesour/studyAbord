#!/usr/bin/env ts-node

/**
 * 测试增强版滚动加载功能
 * 专门用于验证能否获取更多专业数据
 */

import { EnhancedCompassScraper } from '../utils/enhancedCompassScraper';
import { logger } from '../utils/logger';

async function testEnhancedScrolling() {
  console.log('🚀 开始测试增强版滚动加载功能...');
  
  const scraper = new EnhancedCompassScraper({
    headless: false, // 设置为false以便观察滚动过程
    maxRetries: 3,
    delayBetweenRequests: 2000,
    scrollDelay: 1500, // 稍微减少延迟以加快测试
    pageTimeout: 90000 // 增加超时时间
  });

  try {
    console.log('📊 开始爬取专业列表...');
    const startTime = Date.now();
    
    // 只爬取专业列表，不爬取详细信息
    const result = await scraper.scrapeAllMajors();
    
    const duration = Date.now() - startTime;
    
    if (result.success && result.data) {
      console.log('\n✅ 爬取成功!');
      console.log(`📈 总共发现 ${result.data.length} 个专业`);
      console.log(`⏱️  总耗时: ${Math.round(duration / 1000)}秒`);
      console.log(`❌ 失败的URL: ${result.failedUrls.length}`);
      
      // 显示前10个专业的信息
      console.log('\n📋 前10个专业预览:');
      result.data.slice(0, 10).forEach((major, index) => {
        console.log(`${index + 1}. ${major.title} - ${major.university}`);
      });
      
      // 按大学分组统计
      const universityStats = result.data.reduce((stats, major) => {
        const uni = major.university || '未知大学';
        stats[uni] = (stats[uni] || 0) + 1;
        return stats;
      }, {} as Record<string, number>);
      
      console.log('\n🏫 按大学分组统计:');
      Object.entries(universityStats)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 10)
        .forEach(([university, count]) => {
          console.log(`${university}: ${count} 个专业`);
        });
      
      // 保存结果到文件
      const fs = require('fs');
      const outputFile = `enhanced_scroll_test_${Date.now()}.json`;
      fs.writeFileSync(outputFile, JSON.stringify({
        timestamp: new Date().toISOString(),
        totalMajors: result.data.length,
        duration: duration,
        majors: result.data,
        universityStats: universityStats
      }, null, 2));
      
      console.log(`\n💾 结果已保存到: ${outputFile}`);
      
    } else {
      console.error('❌ 爬取失败:', result.error);
    }
    
  } catch (error) {
    console.error('💥 测试过程中出现错误:', error);
  } finally {
    await scraper.stop();
    console.log('🔚 测试完成');
  }
}

// 运行测试
if (require.main === module) {
  testEnhancedScrolling().catch(console.error);
}

export { testEnhancedScrolling };