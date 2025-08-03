#!/usr/bin/env npx ts-node

/**
 * 案例爬虫测试脚本
 * 用法: npx ts-node src/scripts/runCaseScraper.ts [options]
 * 
 * 选项:
 *   --headless          无头模式运行 (默认: true)
 *   --show-browser      显示浏览器 (设置 headless=false)
 *   --max-cases=N       最大爬取案例数 (默认: 100)
 *   --max-scrolls=N     最大滚动次数 (默认: 100)
 *   --delay=N           请求间延迟毫秒数 (默认: 3000)
 *   --test              测试模式，只爬取少量数据
 *   --save-to-db        保存数据到PostgreSQL数据库
 */

import { CaseScraper } from '../utils/caseScraper';
import { CaseDataService } from '../services/caseDataService';
import { initPostgresPool, initializeTables } from '../database/postgres-connection';
import { CaseScrapingConfig } from '../types/case-scraper';
import fs from 'fs';
import path from 'path';

// 解析命令行参数
const args = process.argv.slice(2);
const options = {
  headless: !args.includes('--show-browser'),
  maxCases: parseInt(args.find(arg => arg.startsWith('--max-cases='))?.split('=')[1] || '100'),
  maxScrolls: parseInt(args.find(arg => arg.startsWith('--max-scrolls='))?.split('=')[1] || '100'),
  delay: parseInt(args.find(arg => arg.startsWith('--delay='))?.split('=')[1] || '3000'),
  test: args.includes('--test'),
  saveToDb: args.includes('--save-to-db')
};

// 测试模式配置
if (options.test) {
  options.maxCases = 10;
  options.maxScrolls = 20;
  options.delay = 2000;
}

console.log('🚀 案例爬虫启动');
console.log('配置参数:', options);

async function main() {
  let scraper: CaseScraper | null = null;
  let dataService: CaseDataService | null = null;

  try {
    // 如果需要保存到数据库，初始化PostgreSQL
    if (options.saveToDb) {
      console.log('📊 初始化PostgreSQL数据库...');
      initPostgresPool();
      await initializeTables();
      dataService = new CaseDataService();
      console.log('✅ 数据库初始化完成');
    }

    // 创建爬虫配置
    const config: Partial<CaseScrapingConfig> = {
      headless: options.headless,
      maxCasesToScrape: options.maxCases,
      maxScrollAttempts: options.maxScrolls,
      delayBetweenRequests: options.delay,
      enableResourceBlocking: false, // 为了确保网站正常功能，不启用资源拦截
    };

    console.log('🕷️ 创建爬虫实例...');
    scraper = new CaseScraper(config);

    // 监听进度更新
    const progressInterval = setInterval(() => {
      if (scraper) {
        const progress = scraper.getProgress();
        console.log(`📈 进度: ${progress.scrapedCases}/${progress.totalCases} (${progress.status})`);
        if (progress.currentCase) {
          console.log(`   当前处理: ${progress.currentCase}`);
        }
        if (progress.estimatedTimeRemaining) {
          console.log(`   预计剩余时间: ${Math.round(progress.estimatedTimeRemaining / 60)}分钟`);
        }
      }
    }, 10000); // 每10秒输出一次进度

    console.log('🎯 开始爬取案例数据...');
    const startTime = Date.now();
    
    const result = await scraper.scrapeAllCases();
    
    clearInterval(progressInterval);
    
    const duration = Date.now() - startTime;
    console.log('\n🎉 爬取任务完成!');
    console.log(`⏱️  总耗时: ${Math.round(duration / 1000)}秒`);
    console.log(`📊 成功爬取: ${result.totalScraped} 个案例`);
    console.log(`❌ 失败: ${result.failedUrls.length} 个案例`);
    
    if (result.statistics) {
      console.log('\n📈 统计信息:');
      console.log(`   发现大学: ${result.statistics.universitiesFound} 所`);
      console.log(`   发现专业: ${result.statistics.majorsFound} 个`);
      console.log(`   Offer案例: ${result.statistics.offerCases} 个`);
      console.log(`   拒绝案例: ${result.statistics.rejectCases} 个`);
      console.log(`   等待案例: ${result.statistics.waitlistCases} 个`);
    }

    // 保存数据
    if (result.success && result.data && result.data.length > 0) {
      // 保存到JSON文件
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `cases_${result.totalScraped}_${timestamp}.json`;
      const filepath = path.join(__dirname, '../../scraped_data', filename);
      
      // 确保目录存在
      const dir = path.dirname(filepath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      
      fs.writeFileSync(filepath, JSON.stringify(result.data, null, 2), 'utf8');
      console.log(`💾 数据已保存到: ${filepath}`);

      // 保存到数据库
      if (options.saveToDb && dataService) {
        console.log('💾 保存数据到PostgreSQL数据库...');
        try {
          await dataService.saveCasesData(result.data);
          console.log('✅ 数据库保存完成');
        } catch (dbError) {
          console.error('❌ 数据库保存失败:', dbError);
        }
      }

      // 生成简要报告
      console.log('\n📋 案例样本:');
      result.data.slice(0, 3).forEach((caseInfo, index) => {
        console.log(`${index + 1}. ${caseInfo.title}`);
        console.log(`   大学: ${caseInfo.university}`);
        console.log(`   专业: ${caseInfo.major}`);
        console.log(`   结果: ${caseInfo.admissionResult}`);
        if (caseInfo.gpa || caseInfo.studentInfo?.gpa) {
          console.log(`   GPA: ${caseInfo.gpa || caseInfo.studentInfo?.gpa}`);
        }
        console.log('');
      });
    }

    if (result.failedUrls.length > 0) {
      console.log('\n❌ 失败的URL:');
      result.failedUrls.slice(0, 5).forEach(url => {
        console.log(`   ${url}`);
      });
      if (result.failedUrls.length > 5) {
        console.log(`   ... 还有 ${result.failedUrls.length - 5} 个失败的URL`);
      }
    }

  } catch (error) {
    console.error('💥 爬取过程中出现错误:', error);
    process.exit(1);
  } finally {
    // 清理资源
    if (scraper) {
      try {
        await scraper.stop();
      } catch (stopError) {
        console.warn('停止爬虫时出现警告:', stopError);
      }
    }
  }
}

// 处理进程信号
process.on('SIGINT', async () => {
  console.log('\n🛑 收到中断信号，正在停止爬虫...');
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n🛑 收到终止信号，正在停止爬虫...');
  process.exit(0);
});

// 运行主函数
main().catch(error => {
  console.error('💥 脚本执行失败:', error);
  process.exit(1);
});