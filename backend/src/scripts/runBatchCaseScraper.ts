#!/usr/bin/env npx ts-node

/**
 * 批量案例爬虫脚本 - 支持分批增量爬取和保存
 * 
 * 功能特点:
 * - 增量爬取：先爬取当前页面的20个案例，保存后再加载更多
 * - 每批处理完成后立即保存到PostgreSQL数据库
 * - 移除最大案例数限制，持续爬取直到所有案例完成
 * - 支持学校-专业-案例的三级关联存储
 * - 真正的分批增量处理，避免内存占用过大
 * 
 * 用法: npx ts-node src/scripts/runBatchCaseScraper.ts [options]
 * 
 * 选项:
 *   --headless          无头模式运行 (默认: true)
 *   --show-browser      显示浏览器 (设置 headless=false)
 *   --batch-size=N      每批处理的案例数 (默认: 20)
 *   --delay=N           请求间延迟毫秒数 (默认: 3000)
 *   --test              测试模式，只处理前100个案例
 *   --no-db             不保存到数据库，仅输出到文件
 *   --max-scrolls=N     最大滚动次数 (默认: 500)
 */

import { BatchCaseScraper, BatchScrapingConfig } from '../utils/batchCaseScraper';
import { initPostgresPool, initializeTables } from '../database/postgres-connection';
import fs from 'fs';
import path from 'path';

// 解析命令行参数
const args = process.argv.slice(2);
const options = {
  headless: !args.includes('--show-browser'),
  batchSize: parseInt(args.find(arg => arg.startsWith('--batch-size='))?.split('=')[1] || '20'),
  delay: parseInt(args.find(arg => arg.startsWith('--delay='))?.split('=')[1] || '3000'),
  maxScrolls: parseInt(args.find(arg => arg.startsWith('--max-scrolls='))?.split('=')[1] || '500'),
  test: args.includes('--test'),
  saveToDb: !args.includes('--no-db')
};

// 测试模式配置
if (options.test) {
  options.batchSize = 10;
  options.delay = 2000;
}

console.log('🚀 批量案例爬虫启动');
console.log('配置参数:', {
  ...options,
  说明: options.test ? '测试模式 - 仅处理前100个案例' : '生产模式 - 处理所有案例'
});

async function main() {
  let scraper: BatchCaseScraper | null = null;
  const startTime = Date.now();

  try {
    // 如果需要保存到数据库，初始化PostgreSQL
    if (options.saveToDb) {
      console.log('📊 初始化PostgreSQL数据库...');
      initPostgresPool();
      await initializeTables();
      console.log('✅ 数据库初始化完成');
    } else {
      console.log('⚠️  数据库保存已禁用，结果将仅保存到文件');
    }

    // 创建爬虫配置
    const config: Partial<BatchScrapingConfig> = {
      headless: options.headless,
      batchSize: options.batchSize,
      delayBetweenRequests: options.delay,
      maxScrollAttempts: options.maxScrolls,
      saveToDatabase: options.saveToDb,
      enableResourceBlocking: false, // 确保网站正常功能
      maxTotalCases: options.test ? 100 : undefined // 测试模式限制案例数
    };

    console.log('🕷️ 创建批量爬虫实例...');
    scraper = new BatchCaseScraper(config);

    // 监听进度更新
    const progressInterval = setInterval(() => {
      if (scraper) {
        const progress = scraper.getProgress();
        const elapsed = Date.now() - startTime;
        const elapsedMinutes = Math.round(elapsed / 60000);
        
        console.log(`📈 总体进度: ${progress.scrapedCases}/${progress.totalCases} 案例`);
        console.log(`   当前批次: ${progress.currentBatch}/${progress.totalBatches} (${progress.casesInCurrentBatch} 个案例)`);
        console.log(`   状态: ${progress.status}`);
        console.log(`   已运行: ${elapsedMinutes} 分钟`);
        
        if (progress.currentCase) {
          console.log(`   当前处理: ${progress.currentCase}`);
        }
        
        if (progress.lastBatchResult) {
          const lastBatch = progress.lastBatchResult;
          console.log(`   上批结果: 成功 ${lastBatch.successCount}, 失败 ${lastBatch.failureCount}, 耗时 ${lastBatch.processingTime}ms`);
        }
        
        if (progress.estimatedTimeRemaining && progress.estimatedTimeRemaining > 0) {
          console.log(`   预计剩余: ${Math.round(progress.estimatedTimeRemaining / 60)} 分钟`);
        }
        
        console.log(''); // 空行分隔
      }
    }, 30000); // 每30秒输出一次进度

    console.log('🎯 开始批量爬取案例数据...');
    console.log(`📦 批处理配置: 每批 ${options.batchSize} 个案例`);
    console.log(`💾 数据库保存: ${options.saveToDb ? '启用' : '禁用'}`);
    console.log('');
    
    const result = await scraper.scrapeAllCasesInBatches();
    
    clearInterval(progressInterval);
    
    const duration = Date.now() - startTime;
    const durationMinutes = Math.round(duration / 60000);
    
    console.log('\n🎉 批量爬取任务完成!');
    console.log(`⏱️  总耗时: ${durationMinutes} 分钟 (${Math.round(duration / 1000)} 秒)`);
    console.log(`📊 成功爬取: ${result.totalScraped} 个案例`);
    console.log(`❌ 失败: ${result.failedUrls.length} 个案例`);
    
    if (result.statistics) {
      console.log('\n📈 统计信息:');
      console.log(`   发现大学: ${result.statistics.universitiesFound} 所`);
      console.log(`   发现专业: ${result.statistics.majorsFound} 个`);
      console.log(`   录取案例: ${result.statistics.offerCases} 个`);
    }

    // 保存结果到文件
    const outputDir = path.join(__dirname, '../../scraped_data');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const outputFile = path.join(outputDir, `batch_scraped_cases_${timestamp}.json`);
    
    const outputData = {
      metadata: {
        scrapedAt: new Date().toISOString(),
        totalCases: result.totalScraped,
        failedCases: result.failedUrls.length,
        duration: duration,
        batchSize: options.batchSize,
        saveToDatabase: options.saveToDb,
        statistics: result.statistics
      },
      cases: result.data,
      failedUrls: result.failedUrls
    };

    fs.writeFileSync(outputFile, JSON.stringify(outputData, null, 2), 'utf8');
    console.log(`\n💾 结果已保存到: ${outputFile}`);

    // 如果有失败的案例，单独保存失败列表
    if (result.failedUrls.length > 0) {
      const failedFile = path.join(outputDir, `failed_cases_${timestamp}.json`);
      fs.writeFileSync(failedFile, JSON.stringify({
        failedAt: new Date().toISOString(),
        totalFailed: result.failedUrls.length,
        failedUrls: result.failedUrls
      }, null, 2), 'utf8');
      console.log(`❌ 失败案例列表已保存到: ${failedFile}`);
    }

    // 输出性能统计
    if (result.totalScraped > 0) {
      const casesPerMinute = Math.round(result.totalScraped / (duration / 60000));
      const avgTimePerCase = Math.round(duration / result.totalScraped);
      console.log('\n⚡ 性能统计:');
      console.log(`   处理速度: ${casesPerMinute} 案例/分钟`);
      console.log(`   平均耗时: ${avgTimePerCase} 毫秒/案例`);
    }

    if (options.saveToDb) {
      console.log('\n✅ 所有数据已成功保存到PostgreSQL数据库');
      console.log('   数据结构: 学校 -> 专业 -> 案例 (三级关联)');
    }

    console.log('\n🎯 任务完成! 可以查看数据库或输出文件获取结果。');

  } catch (error) {
    console.error('\n💥 爬取过程中出现错误:', error);
    
    // 保存错误信息
    const errorFile = path.join(__dirname, '../../scraped_data', `error_${Date.now()}.json`);
    fs.writeFileSync(errorFile, JSON.stringify({
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      timestamp: new Date().toISOString(),
      config: options
    }, null, 2), 'utf8');
    
    console.error(`错误信息已保存到: ${errorFile}`);
    process.exit(1);
  } finally {
    // 清理资源
    if (scraper) {
      try {
        await scraper.stop();
      } catch (cleanupError) {
        console.warn('清理资源时出现警告:', cleanupError);
      }
    }
  }
}

// 处理进程信号
process.on('SIGINT', async () => {
  console.log('\n⚠️  收到中断信号，正在安全停止...');
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n⚠️  收到终止信号，正在安全停止...');
  process.exit(0);
});

// 处理未捕获的异常
process.on('uncaughtException', (error) => {
  console.error('💥 未捕获的异常:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('💥 未处理的Promise拒绝:', reason);
  process.exit(1);
});

// 启动主函数
main().catch(error => {
  console.error('💥 主函数执行失败:', error);
  process.exit(1);
});