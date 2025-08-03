#!/usr/bin/env ts-node

import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { EnhancedCompassScraper } from '../utils/enhancedCompassScraper';
import { universityDataService } from '../services/universityDataService';
import { logger } from '../utils/logger';

// 加载环境变量
dotenv.config();

/**
 * 专门爬取 https://m.compassedu.hk/major/0/1 页面所有专业的增强版脚本
 * 使用更激进的滚动策略来获取更多专业
 */
async function scrapeAllCompassMajors() {
  let scraper: EnhancedCompassScraper | null = null;
  
  try {
    console.log('🚀 启动CompassEdu全量专业爬虫系统');
    console.log('目标页面: https://m.compassedu.hk/major/0/1');
    console.log('策略: 激进滚动 + 多次尝试');
    console.log('='.repeat(60));
    
    // 连接数据库
    console.log('\n📊 连接MongoDB数据库...');
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/studyabroad';
    await mongoose.connect(mongoURI);
    console.log('✅ 数据库连接成功');
    
    // 获取命令行参数
    const args = process.argv.slice(2);
    const isHeadless = !args.includes('--show-browser'); // 默认无头模式
    const maxMajors = parseInt(args.find(arg => arg.startsWith('--max='))?.split('=')[1] || '0') || 1000; // 默认1000个专业
    const delayTime = parseInt(args.find(arg => arg.startsWith('--delay='))?.split('=')[1] || '0') || 1000; // 默认1秒延迟
    const maxScrolls = parseInt(args.find(arg => arg.startsWith('--scrolls='))?.split('=')[1] || '0') || 200; // 默认200次滚动
    
    console.log(`\n⚙️ 配置参数:`);
    console.log(`- 显示浏览器: ${!isHeadless ? '是' : '否'}`);
    console.log(`- 最大爬取数量: ${maxMajors}`);
    console.log(`- 请求延迟: ${delayTime}ms`);
    console.log(`- 最大滚动次数: ${maxScrolls}`);
    
    // 创建爬虫实例 - 激进配置
    console.log('\n🕷️ 创建激进配置爬虫实例...');
    scraper = new EnhancedCompassScraper({
      baseUrl: 'https://m.compassedu.hk/major/0/1',
      headless: isHeadless,
      maxRetries: 3,
      delayBetweenRequests: delayTime,
      scrollDelay: 800, // 减少滚动延迟
      maxScrollAttempts: maxScrolls, // 大幅增加滚动次数
      scrollWaitTime: 1500, // 滚动等待时间
      detailPageWaitTime: 3000, // 详情页等待时间
      maxMajorsToScrape: maxMajors,
      pageTimeout: 120000, // 增加页面超时时间到2分钟
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1'
    });
    
    // 开始爬取
    console.log('\n🔍 开始激进爬取专业信息...');
    console.log('📱 使用移动端模式 + 激进滚动策略');
    const startTime = Date.now();
    
    // 监控进度 - 每3秒显示一次
    const progressInterval = setInterval(() => {
      const progress = scraper!.getProgress();
      console.log(`📈 进度: ${progress.scrapedMajors}/${progress.totalMajors} (${progress.status})`);
      if (progress.currentMajor) {
        console.log(`   当前: ${progress.currentMajor}`);
      }
      if (progress.errors.length > 0) {
        console.log(`   错误数: ${progress.errors.length}`);
      }
    }, 3000);
    
    const result = await scraper.scrapeAllMajors();
    clearInterval(progressInterval);
    
    const duration = Date.now() - startTime;
    console.log(`\n⏱️ 爬取完成，总耗时: ${Math.round(duration / 1000)}秒`);
    
    // 显示爬取结果
    if (result.success && result.data && result.data.length > 0) {
      console.log(`\n📈 爬取结果统计:`);
      console.log(`- 成功爬取专业数量: ${result.totalScraped}`);
      console.log(`- 失败URL数量: ${result.failedUrls.length}`);
      
      // 按大学分组统计
      const universityStats = new Map<string, number>();
      result.data.forEach(major => {
        const count = universityStats.get(major.university) || 0;
        universityStats.set(major.university, count + 1);
      });
      
      console.log(`- 涉及大学数量: ${universityStats.size}`);
      
      // 显示前15个成功爬取的专业
      console.log(`\n✅ 成功爬取的专业示例 (前15个):`);
      result.data.slice(0, 15).forEach((major, index) => {
        console.log(`${index + 1}. ${major.title} - ${major.university}`);
      });
      
      if (result.failedUrls.length > 0) {
        console.log(`\n❌ 失败的URL (前10个):`);
        result.failedUrls.slice(0, 10).forEach((url, index) => {
          console.log(`${index + 1}. ${url}`);
        });
      }
      
      // 显示大学分组信息
      console.log(`\n🏫 大学分组详情 (按专业数量排序):`);
      const sortedUniversities = Array.from(universityStats.entries())
        .sort((a, b) => b[1] - a[1]);
      
      sortedUniversities.slice(0, 20).forEach(([universityName, count], index) => {
        console.log(`${index + 1}. ${universityName}: ${count} 个专业`);
      });
      
      if (sortedUniversities.length > 20) {
        console.log(`   ... 还有 ${sortedUniversities.length - 20} 所大学`);
      }
      
      // 保存数据到数据库
      console.log('\n💾 开始保存数据到数据库...');
      const saveStartTime = Date.now();
      
      const universitySummaries = await universityDataService.saveMajorsBatch(result.data);
      
      const saveDuration = Date.now() - saveStartTime;
      console.log(`✅ 数据保存完成，耗时: ${Math.round(saveDuration / 1000)}秒`);
      
      // 显示保存统计
      console.log(`\n📊 数据保存统计:`);
      console.log(`- 成功保存: ${universitySummaries.successCount}`);
      console.log(`- 保存失败: ${universitySummaries.failedCount}`);
      console.log(`- 涉及大学: ${universitySummaries.universities.length}`);
      
      if (universitySummaries.errors.length > 0) {
        console.log(`\n⚠️ 保存错误详情 (前5个):`);
        universitySummaries.errors.slice(0, 5).forEach((error: string, index: number) => {
          console.log(`${index + 1}. ${error}`);
        });
      }
      
      // 获取最终统计信息
      console.log('\n📈 获取数据库最新统计信息...');
      const stats = await universityDataService.getDataStatistics();
      console.log(`- 数据库中总大学数: ${stats.overview.totalUniversities}`);
      console.log(`- 数据库中总专业数: ${stats.overview.totalMajors}`);
      
      console.log(`\n🏆 热门大学 (按专业数量排序):`);
      stats.topUniversitiesByMajorCount.slice(0, 10).forEach((uni: any, index: number) => {
        console.log(`${index + 1}. ${uni.info.name}: ${uni.stats.totalMajors} 个专业`);
      });
      
      console.log(`\n🌍 按国家分布:`);
      stats.universitiesByCountry.slice(0, 10).forEach((country: any, index: number) => {
        console.log(`${index + 1}. ${country._id || '未知'}: ${country.count} 所大学`);
      });
      
      // 显示专业类别分布
      console.log(`\n📚 专业类别分布:`);
      const categoryStats = await getCategoryStatistics();
      categoryStats.slice(0, 15).forEach((cat: any, index: number) => {
        console.log(`${index + 1}. ${cat._id || '未分类'}: ${cat.count} 个专业`);
      });
      
      // 最终总结
      console.log(`\n🎯 爬取总结:`);
      console.log(`- 本次新增专业: ${result.totalScraped}`);
      console.log(`- 数据库总专业: ${stats.overview.totalMajors}`);
      console.log(`- 数据库总大学: ${stats.overview.totalUniversities}`);
      console.log(`- 平均每所大学专业数: ${stats.overview.averageMajorsPerUniversity}`);
      
    } else {
      console.error('\n❌ 爬取失败:', result.error);
      if (result.failedUrls.length > 0) {
        console.log('失败的URL:', result.failedUrls.slice(0, 5));
      }
      process.exit(1);
    }
    
  } catch (error) {
    console.error('\n💥 运行过程中出现严重错误:', error);
    logger.error('全量爬虫运行失败', { error }, 'COMPASS_ALL_SCRAPER');
    process.exit(1);
  } finally {
    // 清理资源
    if (scraper) {
      console.log('\n🧹 清理爬虫资源...');
      await scraper.stop();
    }
    
    // 关闭数据库连接
    await mongoose.disconnect();
    console.log('\n🔌 数据库连接已关闭');
    
    console.log('\n🏁 CompassEdu全量专业爬虫任务完成');
    console.log('='.repeat(60));
    process.exit(0);
  }
}

/**
 * 获取专业类别统计
 */
async function getCategoryStatistics() {
  try {
    const Major = mongoose.model('Major');
    return await Major.aggregate([
      {
        $group: {
          _id: '$projectInfo.direction',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 20 }
    ]);
  } catch (error) {
    console.error('获取专业类别统计失败:', error);
    return [];
  }
}

/**
 * 显示使用帮助
 */
function showHelp() {
  console.log(`
CompassEdu全量专业爬虫使用说明:

用法:
  npm run scrape:all [选项]
  
选项:
  --show-browser      显示浏览器窗口 (默认无头模式)
  --max=<数量>        设置最大爬取专业数量 (默认: 1000)
  --delay=<毫秒>      设置请求间延迟时间 (默认: 1000ms)
  --scrolls=<次数>    设置最大滚动次数 (默认: 200)
  --help              显示此帮助信息

示例:
  npm run scrape:all --show-browser --max=500 --delay=1500 --scrolls=300
  npm run scrape:all --max=2000 --scrolls=500
  npm run scrape:all --show-browser

环境变量:
  MONGODB_URI     MongoDB连接字符串 (默认: mongodb://localhost:27017/studyabroad)
  NODE_ENV        运行环境 (development/production)

注意事项:
  - 该脚本使用激进滚动策略来获取尽可能多的专业
  - 建议在网络稳定的环境下运行
  - 爬取过程可能需要较长时间，请耐心等待
  - 使用更多的滚动次数可能获取更多专业，但也会增加运行时间
`);
}

// 主函数
async function main() {
  const args = process.argv.slice(2);
  
  if (args.includes('--help') || args.includes('-h')) {
    showHelp();
    process.exit(0);
  }
  
  await scrapeAllCompassMajors();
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

export { scrapeAllCompassMajors };