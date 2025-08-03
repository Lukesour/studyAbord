#!/usr/bin/env npx ts-node

/**
 * 案例爬虫基础测试脚本
 * 测试爬虫的基本功能，不保存到数据库
 */

import { CaseScraper } from '../utils/caseScraper';
import { CaseScrapingConfig } from '../types/case-scraper';

async function testBasicScraping() {
  console.log('🧪 开始案例爬虫基础测试');
  
  const config: Partial<CaseScrapingConfig> = {
    headless: false, // 显示浏览器便于调试
    maxCasesToScrape: 5, // 只测试5个案例
    maxScrollAttempts: 10, // 限制滚动次数
    delayBetweenRequests: 2000, // 减少延迟
    enableResourceBlocking: false
  };

  const scraper = new CaseScraper(config);

  try {
    console.log('⏳ 开始爬取...');
    const result = await scraper.scrapeAllCases();

    console.log('\n✅ 测试完成!');
    console.log(`📊 结果统计:`);
    console.log(`   成功: ${result.totalScraped} 个案例`);
    console.log(`   失败: ${result.failedUrls.length} 个案例`);
    console.log(`   耗时: ${Math.round(result.duration / 1000)} 秒`);

    if (result.data && result.data.length > 0) {
      console.log('\n📋 案例样本:');
      result.data.slice(0, 3).forEach((caseInfo, index) => {
        console.log(`\n${index + 1}. ${caseInfo.title}`);
        console.log(`   大学: ${caseInfo.university}`);
        console.log(`   专业: ${caseInfo.major}`);
        console.log(`   结果: ${caseInfo.admissionResult}`);
        console.log(`   详情页: ${caseInfo.detailUrl}`);
        
        if (caseInfo.studentInfo) {
          console.log(`   学生背景:`);
          if (caseInfo.studentInfo.university) {
            console.log(`     本科院校: ${caseInfo.studentInfo.university}`);
          }
          if (caseInfo.studentInfo.gpa) {
            console.log(`     GPA: ${caseInfo.studentInfo.gpa}`);
          }
        }
        
        if (caseInfo.testScores) {
          const scores = [];
          if (caseInfo.testScores.ielts) scores.push(`IELTS: ${caseInfo.testScores.ielts}`);
          if (caseInfo.testScores.toefl) scores.push(`TOEFL: ${caseInfo.testScores.toefl}`);
          if (caseInfo.testScores.gre) scores.push(`GRE: ${caseInfo.testScores.gre}`);
          if (caseInfo.testScores.gmat) scores.push(`GMAT: ${caseInfo.testScores.gmat}`);
          
          if (scores.length > 0) {
            console.log(`   考试成绩: ${scores.join(', ')}`);
          }
        }
      });
    }

    if (result.failedUrls.length > 0) {
      console.log('\n❌ 失败的案例:');
      result.failedUrls.forEach(url => {
        console.log(`   ${url}`);
      });
    }

    console.log('\n🎉 基础测试通过!');

  } catch (error) {
    console.error('❌ 测试失败:', error);
    process.exit(1);
  } finally {
    await scraper.stop();
  }
}

// 运行测试
testBasicScraping().catch(error => {
  console.error('💥 测试脚本执行失败:', error);
  process.exit(1);
});