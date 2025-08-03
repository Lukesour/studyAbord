#!/usr/bin/env ts-node

/**
 * 测试等待优化版爬虫
 * 专门针对需要长时间等待内容加载的情况
 */

import { WaitBasedCompassScraper } from './src/utils/waitBasedScraper';

async function testWaitBasedScraper() {
  console.log('🚀 开始测试等待优化版爬虫...');
  console.log('⏰ 此版本会等待更长时间以确保内容完全加载');
  
  const scraper = new WaitBasedCompassScraper({
    headless: false, // 显示浏览器以便观察
    maxRetries: 3,
    delayBetweenRequests: 2000,
    scrollDelay: 8000, // 8秒等待时间
    pageTimeout: 180000 // 3分钟超时
  });

  try {
    const startTime = Date.now();
    
    console.log('📝 配置信息:');
    console.log('- 滚动后等待时间: 8秒');
    console.log('- 每5次滚动深度等待: 15秒');
    console.log('- 页面超时: 3分钟');
    console.log('- 最大滚动次数: 200次');
    console.log('- 连续10次无变化后停止\n');
    
    // 执行爬取
    const result = await scraper.scrapeAllMajors();
    
    const endTime = Date.now();
    const duration = Math.round((endTime - startTime) / 1000);
    
    console.log('\n📊 等待优化版爬虫结果统计:');
    console.log(`✅ 成功: ${result.success}`);
    console.log(`📚 总专业数: ${result.totalScraped}`);
    console.log(`❌ 失败数: ${result.failedUrls.length}`);
    console.log(`⏱️ 总耗时: ${duration} 秒 (${Math.round(duration/60)} 分钟)`);
    
    if (result.data && result.data.length > 0) {
      console.log('\n🎯 专业列表统计:');
      
      // 按大学分组统计
      const universityStats = result.data.reduce((acc: any, major) => {
        const uni = major.university || '未知大学';
        acc[uni] = (acc[uni] || 0) + 1;
        return acc;
      }, {});
      
      const totalUniversities = Object.keys(universityStats).length;
      console.log(`🏫 涉及大学数量: ${totalUniversities} 所`);
      
      console.log('\n🏆 专业数量最多的大学 (前10名):');
      Object.entries(universityStats)
        .sort(([,a], [,b]) => (b as number) - (a as number))
        .slice(0, 10)
        .forEach(([university, count], index) => {
          console.log(`${index + 1}. ${university}: ${count} 个专业`);
        });
      
      console.log('\n📋 专业列表示例 (前30个):');
      result.data.slice(0, 30).forEach((major, index) => {
        console.log(`${index + 1}. ${major.title}`);
      });
      
      // 成功评估
      if (result.totalScraped > 50) {
        console.log('\n🎉 成功！获取了大量专业信息');
        console.log('✅ 等待策略有效，建议使用此版本进行完整爬取');
      } else if (result.totalScraped > 20) {
        console.log('\n👍 有改进！获取的专业数量有所增加');
        console.log('💡 可以考虑进一步增加等待时间');
      } else {
        console.log('\n⚠️ 专业数量仍然较少，可能需要其他策略');
        console.log('💡 建议检查网站是否需要登录或有其他限制');
      }
    }
    
    if (result.error) {
      console.log('\n❌ 错误信息:', result.error);
    }
    
  } catch (error) {
    console.error('❌ 测试过程中出现错误:', error);
  } finally {
    await scraper.stop();
  }
}

// 运行测试
if (require.main === module) {
  testWaitBasedScraper()
    .then(() => {
      console.log('\n✅ 测试完成');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ 测试失败:', error);
      process.exit(1);
    });
}

export { testWaitBasedScraper };