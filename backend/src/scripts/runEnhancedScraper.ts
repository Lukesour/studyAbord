#!/usr/bin/env ts-node

import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { EnhancedCompassEduScraper } from '../utils/enhancedCompassScraper';
import { UniversityDataService } from '../services/universityDataService';
import { logger } from '../utils/logger';

// 加载环境变量
dotenv.config();

/**
 * 运行增强版CompassEdu爬虫
 */
async function runEnhancedScraper() {
  let scraper: EnhancedCompassEduScraper | null = null;
  
  try {
    console.log('🚀 启动增强版CompassEdu爬虫系统');
    console.log('='.repeat(60));
    
    // 连接数据库
    console.log('\n📊 连接MongoDB数据库...');
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/studyabroad';
    await mongoose.connect(mongoURI);
    console.log('✅ 数据库连接成功');
    
    // 获取命令行参数
    const args = process.argv.slice(2);
    const isTestMode = args.includes('--test');
    const isHeadless = args.includes('--headless');
    const maxMajors = parseInt(args.find(arg => arg.startsWith('--max='))?.split('=')[1] || '0') || (isTestMode ? 50 : 1000);
    
    console.log(`\n⚙️ 配置参数:`);
    console.log(`- 测试模式: ${isTestMode ? '是' : '否'}`);
    console.log(`- 无头模式: ${isHeadless ? '是' : '否'}`);
    console.log(`- 最大爬取数量: ${maxMajors}`);
    
    // 创建爬虫实例
    console.log('\n🕷️ 创建增强版爬虫实例...');
    scraper = new EnhancedCompassEduScraper({
      headless: isHeadless,
      maxRetries: 3,
      delayBetweenRequests: isTestMode ? 3000 : 2000,
      scrollDelay: isTestMode ? 2000 : 1000,
      maxScrollAttempts: isTestMode ? 10 : 50,
      scrollWaitTime: isTestMode ? 3000 : 2000,
      detailPageWaitTime: isTestMode ? 4000 : 3000,
      maxMajorsToScrape: maxMajors
    });
    
    // 开始爬取
    console.log('\n🔍 开始爬取专业信息...');
    const startTime = Date.now();
    
    // 监控进度
    const progressInterval = setInterval(() => {
      const progress = scraper!.getProgress();
      console.log(`📈 进度: ${progress.scrapedMajors}/${progress.totalMajors} (${progress.status})`);
      if (progress.currentMajor) {
        console.log(`   当前: ${progress.currentMajor}`);
      }
    }, 10000); // 每10秒显示一次进度
    
    const result = await scraper.scrapeAllMajors();
    clearInterval(progressInterval);
    
    const duration = Date.now() - startTime;
    console.log(`\n⏱️ 爬取完成，总耗时: ${Math.round(duration / 1000)}秒`);
    
    // 显示爬取结果
    if (result.success && result.data && result.data.length > 0) {
      console.log(`\n📈 爬取结果统计:`);
      console.log(`- 成功爬取专业数量: ${result.totalScraped}`);
      console.log(`- 失败URL数量: ${result.failedUrls.length}`);
      console.log(`- 按大学分组数量: ${result.universityData?.size || 0}`);
      
      if (result.failedUrls.length > 0) {
        console.log(`\n❌ 失败的URL (前5个):`);
        result.failedUrls.slice(0, 5).forEach((url, index) => {
          console.log(`${index + 1}. ${url}`);
        });
      }
      
      // 显示大学分组信息
      if (result.universityData && result.universityData.size > 0) {
        console.log(`\n🏫 大学分组详情:`);
        const sortedUniversities = Array.from(result.universityData.entries())
          .sort((a, b) => b[1].totalMajors - a[1].totalMajors);
        
        sortedUniversities.slice(0, 10).forEach(([universityName, universityData], index) => {
          console.log(`${index + 1}. ${universityName}: ${universityData.totalMajors} 个专业`);
        });
        
        if (sortedUniversities.length > 10) {
          console.log(`   ... 还有 ${sortedUniversities.length - 10} 所大学`);
        }
      }
      
      // 保存数据到数据库
      console.log('\n💾 开始保存数据到数据库...');
      const saveStartTime = Date.now();
      
      const universitySummaries = await UniversityDataService.saveScrapedDataByUniversity(result.data);
      
      const saveDuration = Date.now() - saveStartTime;
      console.log(`✅ 数据保存完成，耗时: ${Math.round(saveDuration / 1000)}秒`);
      
      // 显示保存统计
      console.log(`\n📊 数据保存统计:`);
      let totalNew = 0, totalUpdated = 0, totalErrors = 0;
      
      universitySummaries.forEach(summary => {
        totalNew += summary.newMajors;
        totalUpdated += summary.updatedMajors;
        totalErrors += summary.errors.length;
      });
      
      console.log(`- 处理大学数量: ${universitySummaries.length}`);
      console.log(`- 新增专业: ${totalNew}`);
      console.log(`- 更新专业: ${totalUpdated}`);
      console.log(`- 错误数量: ${totalErrors}`);
      
      if (totalErrors > 0) {
        console.log(`\n⚠️ 保存错误详情:`);
        universitySummaries.forEach(summary => {
          if (summary.errors.length > 0) {
            console.log(`${summary.universityName}: ${summary.errors.length} 个错误`);
            summary.errors.slice(0, 2).forEach(error => {
              console.log(`  - ${error}`);
            });
          }
        });
      }
      
      // 获取最终统计信息
      console.log('\n📈 获取数据库统计信息...');
      const stats = await UniversityDataService.getUniversityStatistics();
      console.log(`- 数据库中总大学数: ${stats.totalUniversities}`);
      console.log(`- 数据库中总专业数: ${stats.totalMajors}`);
      
      console.log(`\n🏆 热门大学 (按专业数量排序):`);
      stats.topUniversitiesByMajorCount.slice(0, 5).forEach((uni: any, index: number) => {
        console.log(`${index + 1}. ${uni.info.name}: ${uni.stats.totalMajors} 个专业`);
      });
      
      console.log(`\n🌍 按国家分布:`);
      stats.universitiesByCountry.slice(0, 5).forEach((country: any, index: number) => {
        console.log(`${index + 1}. ${country._id || '未知'}: ${country.count} 所大学`);
      });
      
    } else {
      console.error('\n❌ 爬取失败:', result.error);
      process.exit(1);
    }
    
  } catch (error) {
    console.error('\n💥 运行过程中出现严重错误:', error);
    process.exit(1);
  } finally {
    // 清理资源
    if (scraper) {
      await scraper.stop();
    }
    
    // 关闭数据库连接
    await mongoose.disconnect();
    console.log('\n🔌 数据库连接已关闭');
    
    console.log('\n🏁 增强版爬虫任务完成');
    console.log('='.repeat(60));
    process.exit(0);
  }
}

/**
 * 显示使用帮助
 */
function showHelp() {
  console.log(`
增强版CompassEdu爬虫使用说明:

用法:
  npm run scraper:enhanced [选项]
  
选项:
  --test          测试模式 (限制爬取数量和增加延迟)
  --headless      无头模式运行 (不显示浏览器窗口)
  --max=<数量>    设置最大爬取专业数量 (默认: 测试模式50, 正常模式1000)
  --help          显示此帮助信息

示例:
  npm run scraper:enhanced --test --headless --max=20
  npm run scraper:enhanced --headless --max=500
  npm run scraper:enhanced --test

环境变量:
  MONGODB_URI     MongoDB连接字符串 (默认: mongodb://localhost:27017/studyabroad)
  NODE_ENV        运行环境 (development/production)
`);
}

// 主函数
async function main() {
  const args = process.argv.slice(2);
  
  if (args.includes('--help') || args.includes('-h')) {
    showHelp();
    process.exit(0);
  }
  
  await runEnhancedScraper();
}

// 处理未捕获的异常
process.on('unhandledRejection', (reason, promise) => {
  console.error('未处理的Promise拒绝:', reason);
  process.exit(1);
});

process.on('uncaughtException', (error) => {
  console.error('未捕获的异常:', error);
  process.exit(1);
});

// 处理中断信号
process.on('SIGINT', async () => {
  console.log('\n\n⚠️ 收到中断信号，正在安全退出...');
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n\n⚠️ 收到终止信号，正在安全退出...');
  process.exit(0);
});

// 如果直接运行此脚本
if (require.main === module) {
  main().catch(console.error);
}

export { runEnhancedScraper };