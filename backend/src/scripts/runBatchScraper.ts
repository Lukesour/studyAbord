#!/usr/bin/env ts-node

/**
 * 分批爬取CompassEdu专业信息脚本
 * 每次处理100个专业，保存到MongoDB后再继续下一批
 */

import { BatchCompassScraper } from '../utils/batchCompassScraper';
import { logger } from '../utils/logger';
import { connectDB } from '../database/connection';

interface ScriptOptions {
  batchSize?: number;
  headless?: boolean;
  resumeFromBatch?: number;
  maxBatches?: number;
  delayBetweenRequests?: number;
  scrollDelay?: number;
}

async function runBatchScraper(options: ScriptOptions = {}) {
  console.log('🚀 启动分批CompassEdu专业信息爬取器...');
  
  try {
    // 连接数据库
    console.log('📊 连接MongoDB数据库...');
    await connectDB();
    console.log('✅ 数据库连接成功');

    // 创建分批爬虫实例
    const scraper = new BatchCompassScraper({
      batchSize: options.batchSize || 100,
      headless: options.headless !== false, // 默认为true
      saveToDB: true,
      resumeFromBatch: options.resumeFromBatch || 1,
      delayBetweenRequests: options.delayBetweenRequests || 3000,
      scrollDelay: options.scrollDelay || 2000,
      maxRetries: 3,
      pageTimeout: 90000
    });

    console.log('📋 配置信息:');
    console.log(`   - 批次大小: ${options.batchSize || 100} 个专业/批`);
    console.log(`   - 无头模式: ${options.headless !== false}`);
    console.log(`   - 开始批次: ${options.resumeFromBatch || 1}`);
    console.log(`   - 请求延迟: ${options.delayBetweenRequests || 3000}ms`);
    console.log(`   - 滚动延迟: ${options.scrollDelay || 2000}ms`);

    // 开始分批爬取
    console.log('\n🔄 开始分批爬取...');
    const startTime = Date.now();
    
    const result = await scraper.scrapeInBatches();
    
    const duration = Date.now() - startTime;
    
    // 输出最终结果
    console.log('\n' + '='.repeat(60));
    console.log('📊 分批爬取任务完成!');
    console.log('='.repeat(60));
    
    if (result.success) {
      console.log(`✅ 状态: 成功`);
      console.log(`📈 总共处理: ${result.totalScraped} 个专业`);
      console.log(`⏱️  总耗时: ${Math.round(duration / 1000)}秒`);
      console.log(`⚡ 平均速度: ${Math.round(result.totalScraped / (duration / 1000))} 个专业/秒`);
      
      const progress = scraper.getProgress();
      console.log(`💾 成功保存: ${progress.totalSaved} 个专业`);
      console.log(`❌ 错误数量: ${progress.errors.length}`);
      
      if (progress.errors.length > 0) {
        console.log('\n⚠️  错误详情 (前5个):');
        progress.errors.slice(0, 5).forEach((error, index) => {
          console.log(`   ${index + 1}. ${error}`);
        });
      }
      
      // 保存结果摘要
      const summaryFile = `batch_scraping_summary_${Date.now()}.json`;
      const fs = require('fs');
      fs.writeFileSync(summaryFile, JSON.stringify({
        timestamp: new Date().toISOString(),
        success: result.success,
        totalScraped: result.totalScraped,
        totalSaved: progress.totalSaved,
        duration: duration,
        batchSize: options.batchSize || 100,
        totalBatches: progress.totalBatches,
        errors: progress.errors,
        config: {
          headless: options.headless !== false,
          delayBetweenRequests: options.delayBetweenRequests || 3000,
          scrollDelay: options.scrollDelay || 2000
        }
      }, null, 2));
      
      console.log(`📄 结果摘要已保存到: ${summaryFile}`);
      
    } else {
      console.log(`❌ 状态: 失败`);
      console.log(`💥 错误: ${result.error}`);
    }
    
  } catch (error) {
    console.error('💥 脚本执行失败:', error);
    process.exit(1);
  }
}

// 解析命令行参数
function parseArgs(): ScriptOptions {
  const args = process.argv.slice(2);
  const options: ScriptOptions = {};
  
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    
    switch (arg) {
      case '--batch-size':
        options.batchSize = parseInt(args[++i]) || 100;
        break;
      case '--headless':
        options.headless = true;
        break;
      case '--show-browser':
        options.headless = false;
        break;
      case '--resume-from':
        options.resumeFromBatch = parseInt(args[++i]) || 1;
        break;
      case '--max-batches':
        options.maxBatches = parseInt(args[++i]);
        break;
      case '--delay':
        options.delayBetweenRequests = parseInt(args[++i]) || 3000;
        break;
      case '--scroll-delay':
        options.scrollDelay = parseInt(args[++i]) || 2000;
        break;
      case '--help':
        console.log(`
分批CompassEdu专业信息爬取器

用法: npm run scrape:batch [选项]

选项:
  --batch-size <数量>     每批处理的专业数量 (默认: 100)
  --headless             使用无头模式 (默认)
  --show-browser         显示浏览器窗口
  --resume-from <批次>    从指定批次开始 (默认: 1)
  --max-batches <数量>    最大处理批次数
  --delay <毫秒>         请求间延迟 (默认: 3000)
  --scroll-delay <毫秒>   滚动延迟 (默认: 2000)
  --help                 显示此帮助信息

示例:
  npm run scrape:batch                           # 默认配置
  npm run scrape:batch -- --batch-size 50       # 每批50个专业
  npm run scrape:batch -- --show-browser        # 显示浏览器
  npm run scrape:batch -- --resume-from 3       # 从第3批开始
        `);
        process.exit(0);
        break;
    }
  }
  
  return options;
}

// 主函数
async function main() {
  const options = parseArgs();
  
  // 处理进程信号
  process.on('SIGINT', () => {
    console.log('\n⏹️  收到中断信号，正在安全退出...');
    process.exit(0);
  });
  
  process.on('SIGTERM', () => {
    console.log('\n⏹️  收到终止信号，正在安全退出...');
    process.exit(0);
  });
  
  await runBatchScraper(options);
}

// 运行脚本
if (require.main === module) {
  main().catch(error => {
    console.error('💥 脚本执行失败:', error);
    process.exit(1);
  });
}

export { runBatchScraper };