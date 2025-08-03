#!/usr/bin/env ts-node

/**
 * 测试超级增强版爬虫
 */

import { SuperEnhancedCompassScraper } from './src/utils/superEnhancedScraper';

async function testSuperScraper() {
  console.log('🚀 开始测试超级增强版爬虫...');
  
  const scraper = new SuperEnhancedCompassScraper({
    headless: false, // 显示浏览器以便观察
    maxRetries: 3,
    delayBetweenRequests: 1500,
    scrollDelay: 3000,
    pageTimeout: 120000
  });

  try {
    const startTime = Date.now();
    
    // 执行爬取
    const result = await scraper.scrapeAllMajors();
    
    const endTime = Date.now();
    const duration = Math.round((endTime - startTime) / 1000);
    
    console.log('\n📊 超级爬虫结果统计:');
    console.log(`✅ 成功: ${result.success}`);
    console.log(`📚 总专业数: ${result.totalScraped}`);
    console.log(`❌ 失败数: ${result.failedUrls.length}`);
    console.log(`⏱️ 总耗时: ${duration} 秒`);
    
    if (result.data && result.data.length > 0) {
      console.log('\n🎯 专业列表预览:');
      result.data.slice(0, 20).forEach((major, index) => {
        console.log(`${index + 1}. ${major.title} - ${major.university}`);
      });
      
      // 按大学分组统计
      const universityStats = result.data.reduce((acc: any, major) => {
        const uni = major.university || '未知大学';
        acc[uni] = (acc[uni] || 0) + 1;
        return acc;
      }, {});
      
      console.log('\n🏫 大学专业数量统计 (前15名):');
      Object.entries(universityStats)
        .sort(([,a], [,b]) => (b as number) - (a as number))
        .slice(0, 15)
        .forEach(([university, count]) => {
          console.log(`${university}: ${count} 个专业`);
        });
        
      // 显示总大学数
      const totalUniversities = Object.keys(universityStats).length;
      console.log(`\n🎓 总共涉及 ${totalUniversities} 所大学`);
      
      // 如果专业数量仍然很少，给出建议
      if (result.totalScraped <= 25) {
        console.log('\n⚠️  专业数量仍然较少，可能的原因:');
        console.log('1. 网站使用了复杂的反爬虫机制');
        console.log('2. 需要特殊的认证或登录');
        console.log('3. 内容通过复杂的AJAX异步加载');
        console.log('4. 网站结构发生了变化');
        console.log('\n💡 建议:');
        console.log('- 运行调试脚本: npm run debug:scroll');
        console.log('- 检查网站是否需要登录');
        console.log('- 分析网络请求找出API接口');
      } else {
        console.log(`\n🎉 成功！获取了 ${result.totalScraped} 个专业信息`);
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
  testSuperScraper()
    .then(() => {
      console.log('\n✅ 测试完成');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ 测试失败:', error);
      process.exit(1);
    });
}

export { testSuperScraper };