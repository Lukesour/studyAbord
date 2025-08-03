#!/usr/bin/env ts-node

/**
 * 测试改进后的滚动功能
 * 验证基于loadMore函数的新滚动策略
 */

import { EnhancedCompassScraper } from './src/utils/enhancedCompassScraper';

async function testImprovedScroll() {
  console.log('🚀 测试改进后的滚动功能...\n');

  const scraper = new EnhancedCompassScraper({
    headless: false, // 设置为false以便观察
    enableResourceBlocking: false, // 确保网站正常加载
    maxRetries: 1,
    delayBetweenRequests: 2000,
    scrollDelay: 3000,
    pageTimeout: 120000
  });

  try {
    console.log('📱 开始访问专业列表页面...');
    
    // 只测试专业列表的提取，不进行详情页爬取
    const result = await scraper.scrapeAllMajors();
    
    if (result.success && result.data) {
      console.log('\n🎉 测试成功!');
      console.log(`📊 总共发现 ${result.data.length} 个专业`);
      console.log(`⏱️  总耗时: ${Math.round(result.duration / 1000)} 秒`);
      
      // 显示前几个专业作为示例
      console.log('\n📋 前5个专业示例:');
      result.data.slice(0, 5).forEach((major, index) => {
        console.log(`${index + 1}. ${major.title} - ${major.university}`);
      });
      
      // 按大学分组统计
      const universityStats = new Map<string, number>();
      result.data.forEach(major => {
        const count = universityStats.get(major.university) || 0;
        universityStats.set(major.university, count + 1);
      });
      
      console.log('\n🏫 按大学分组统计:');
      Array.from(universityStats.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .forEach(([university, count]) => {
          console.log(`   ${university}: ${count} 个专业`);
        });
        
    } else {
      console.log('❌ 测试失败:', result.error);
      if (result.failedUrls.length > 0) {
        console.log('失败的URL:', result.failedUrls);
      }
    }
    
  } catch (error) {
    console.error('❌ 测试过程中出现错误:', error);
  } finally {
    await scraper.stop();
  }
}

// 运行测试
testImprovedScroll().catch(console.error);