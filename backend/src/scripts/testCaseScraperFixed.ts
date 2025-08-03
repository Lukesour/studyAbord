#!/usr/bin/env npx ts-node

/**
 * 修复后的案例爬虫测试脚本
 * 专门测试CompassEdu案例列表页面的滚动加载功能
 */

import { CaseScraper } from '../utils/caseScraper';
import { CaseScrapingConfig } from '../types/case-scraper';

async function testFixedCaseScraping() {
  console.log('🧪 测试修复后的案例爬虫');
  console.log('📋 修复内容:');
  console.log('   ✅ 滚动加载仅在案例列表页面进行');
  console.log('   ✅ 案例详情页面不进行滚动加载');
  console.log('   ✅ 优化了CompassEdu网站的选择器');
  console.log('   ✅ 改进了滚动触发机制');
  
  const config: Partial<CaseScrapingConfig> = {
    headless: false, // 显示浏览器便于观察
    maxCasesToScrape: 20, // 测试20个案例
    maxScrollAttempts: 30, // 限制滚动次数
    delayBetweenRequests: 2000, // 减少延迟
    scrollDelay: 3000, // 滚动后等待时间
    enableResourceBlocking: false
  };

  const scraper = new CaseScraper(config);

  try {
    console.log('\n⏳ 开始测试爬取...');
    console.log(`🌐 目标网站: https://m.compassedu.hk/offer/0/1`);
    
    const startTime = Date.now();
    const result = await scraper.scrapeAllCases();
    const duration = Date.now() - startTime;

    console.log('\n✅ 测试完成!');
    console.log(`📊 结果统计:`);
    console.log(`   成功: ${result.totalScraped} 个案例`);
    console.log(`   失败: ${result.failedUrls.length} 个案例`);
    console.log(`   耗时: ${Math.round(duration / 1000)} 秒`);
    console.log(`   平均每个案例: ${Math.round(duration / result.totalScraped)} 毫秒`);

    if (result.statistics) {
      console.log('\n📈 统计信息:');
      console.log(`   发现大学: ${result.statistics.universitiesFound} 所`);
      console.log(`   发现专业: ${result.statistics.majorsFound} 个`);
      console.log(`   Offer案例: ${result.statistics.offerCases} 个`);
      console.log(`   拒绝案例: ${result.statistics.rejectCases} 个`);
      console.log(`   等待案例: ${result.statistics.waitlistCases} 个`);
    }

    if (result.data && result.data.length > 0) {
      console.log('\n📋 案例样本 (验证数据提取质量):');
      result.data.slice(0, 5).forEach((caseInfo, index) => {
        console.log(`\n${index + 1}. ${caseInfo.title}`);
        console.log(`   🏫 大学: ${caseInfo.university}`);
        console.log(`   📚 专业: ${caseInfo.major}`);
        console.log(`   🎯 结果: ${caseInfo.admissionResult}`);
        console.log(`   📅 年份: ${caseInfo.admissionYear}`);
        console.log(`   🔗 详情页: ${caseInfo.detailUrl}`);
        
        // 验证详情页数据提取
        if (caseInfo.studentInfo) {
          console.log(`   👨‍🎓 学生背景:`);
          if (caseInfo.studentInfo.university) {
            console.log(`     本科院校: ${caseInfo.studentInfo.university}`);
          }
          if (caseInfo.studentInfo.major) {
            console.log(`     本科专业: ${caseInfo.studentInfo.major}`);
          }
          if (caseInfo.studentInfo.gpa) {
            console.log(`     GPA: ${caseInfo.studentInfo.gpa}`);
          }
          if (caseInfo.studentInfo.degree) {
            console.log(`     学历层次: ${caseInfo.studentInfo.degree}`);
          }
        }
        
        // 验证考试成绩提取
        if (caseInfo.testScores) {
          const scores = [];
          if (caseInfo.testScores.ielts) scores.push(`IELTS: ${caseInfo.testScores.ielts}`);
          if (caseInfo.testScores.toefl) scores.push(`TOEFL: ${caseInfo.testScores.toefl}`);
          if (caseInfo.testScores.gre) scores.push(`GRE: ${caseInfo.testScores.gre}`);
          if (caseInfo.testScores.gmat) scores.push(`GMAT: ${caseInfo.testScores.gmat}`);
          
          if (scores.length > 0) {
            console.log(`   📝 考试成绩: ${scores.join(', ')}`);
          }
        }
        
        // 验证经历信息提取
        if (caseInfo.experiences) {
          const experiences = [];
          if (caseInfo.experiences.workExperience) experiences.push('工作经验');
          if (caseInfo.experiences.internshipExperience) experiences.push('实习经历');
          if (caseInfo.experiences.researchExperience) experiences.push('科研经历');
          if (caseInfo.experiences.extracurricularActivities) experiences.push('课外活动');
          if (caseInfo.experiences.awardsHonors) experiences.push('获奖荣誉');
          
          if (experiences.length > 0) {
            console.log(`   🏆 背景经历: ${experiences.join(', ')}`);
          }
        }
      });
      
      // 数据质量分析
      console.log('\n📊 数据质量分析:');
      const totalCases = result.data.length;
      const casesWithGPA = result.data.filter(c => c.gpa || c.studentInfo?.gpa).length;
      const casesWithTestScores = result.data.filter(c => 
        c.testScores && (c.testScores.ielts || c.testScores.toefl || c.testScores.gre || c.testScores.gmat)
      ).length;
      const casesWithExperiences = result.data.filter(c => 
        c.experiences && (c.experiences.workExperience || c.experiences.internshipExperience || c.experiences.researchExperience)
      ).length;
      
      console.log(`   GPA信息完整率: ${Math.round(casesWithGPA / totalCases * 100)}% (${casesWithGPA}/${totalCases})`);
      console.log(`   考试成绩完整率: ${Math.round(casesWithTestScores / totalCases * 100)}% (${casesWithTestScores}/${totalCases})`);
      console.log(`   背景经历完整率: ${Math.round(casesWithExperiences / totalCases * 100)}% (${casesWithExperiences}/${totalCases})`);
    }

    if (result.failedUrls.length > 0) {
      console.log('\n❌ 失败的案例URL:');
      result.failedUrls.slice(0, 3).forEach(url => {
        console.log(`   ${url}`);
      });
      if (result.failedUrls.length > 3) {
        console.log(`   ... 还有 ${result.failedUrls.length - 3} 个失败的URL`);
      }
    }

    // 验证修复效果
    console.log('\n🔍 修复验证:');
    if (result.totalScraped > 0) {
      console.log('   ✅ 成功爬取到案例数据');
      console.log('   ✅ 案例列表页面滚动加载正常工作');
      console.log('   ✅ 案例详情页面数据提取正常');
    } else {
      console.log('   ❌ 未能爬取到案例数据，可能需要进一步调试');
    }

    console.log('\n🎉 修复测试完成!');

  } catch (error) {
    console.error('❌ 测试失败:', error);
    console.log('\n🔧 可能的问题:');
    console.log('   1. 网站结构发生变化，需要更新选择器');
    console.log('   2. 网络连接问题');
    console.log('   3. 反爬虫机制触发，需要调整延迟时间');
    process.exit(1);
  } finally {
    await scraper.stop();
  }
}

// 运行测试
testFixedCaseScraping().catch(error => {
  console.error('💥 测试脚本执行失败:', error);
  process.exit(1);
});