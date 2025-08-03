#!/usr/bin/env ts-node

import puppeteer, { Browser, Page } from 'puppeteer';
import { query, transaction } from '../database/postgres-connection';
import { logger } from '../utils/logger';

/**
 * 修复数据库中已有的错误title数据
 * 重新访问每个案例的详情页面，提取正确的标题
 */

interface CaseToFix {
  id: number;
  case_url: string;
  current_title: string;
}

async function fixExistingTitles() {
  let browser: Browser | null = null;
  
  try {
    logger.info('开始修复数据库中的错误title...', undefined, 'TITLE_FIXER');
    
    // 获取所有需要修复的案例
    const casesToFix = await query(`
      SELECT id, case_url, title as current_title 
      FROM admission_cases 
      WHERE title = '香港城市大学电脑科学理学硕士（CityU-DG）研究生offer一枚'
      ORDER BY id
    `);
    
    if (casesToFix.rows.length === 0) {
      logger.info('没有找到需要修复的title', undefined, 'TITLE_FIXER');
      return;
    }
    
    logger.info(`找到 ${casesToFix.rows.length} 个需要修复的案例`, undefined, 'TITLE_FIXER');
    
    // 启动浏览器
    browser = await puppeteer.launch({
      headless: false, // 显示浏览器便于调试
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage'
      ],
      defaultViewport: {
        width: 375,
        height: 812,
        isMobile: true,
        hasTouch: true
      }
    });
    
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 14_7_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.1.2 Mobile/15E148 Safari/604.1');
    
    let fixedCount = 0;
    let errorCount = 0;
    
    // 逐个处理案例
    for (let i = 0; i < casesToFix.rows.length; i++) {
      const caseData = casesToFix.rows[i] as CaseToFix;
      
      try {
        logger.info(`处理案例 ${i + 1}/${casesToFix.rows.length}: ${caseData.case_url}`, undefined, 'TITLE_FIXER');
        
        // 访问详情页面
        await page.goto(caseData.case_url, { waitUntil: 'networkidle2' });
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        // 提取正确的标题
        const correctTitle = await page.evaluate(() => {
          // 尝试多种方式提取标题
          const titleSelectors = [
            'h1',
            '.title',
            '[class*="title"]',
            '.headline',
            '[class*="headline"]',
            '.article-title',
            '[class*="article-title"]',
            '.post-title',
            '[class*="post-title"]'
          ];
          
          for (const selector of titleSelectors) {
            const element = document.querySelector(selector);
            if (element && element.textContent) {
              const title = element.textContent.trim();
              if (title && title.length > 10 && !title.includes('CompassEdu')) {
                return title;
              }
            }
          }
          
          // 如果没有找到，尝试从页面标题获取
          const documentTitle = document.title;
          if (documentTitle && documentTitle.length > 10 && !documentTitle.includes('CompassEdu')) {
            return documentTitle;
          }
          
          // 最后尝试从页面内容中提取
          const contentElements = document.querySelectorAll('p, div, span');
          for (let i = 0; i < contentElements.length; i++) {
            const element = contentElements[i];
            const text = element.textContent?.trim() || '';
            if (text.includes('offer') && text.includes('研究生') && text.length < 200) {
              return text;
            }
          }
          
          return null;
        });
        
        if (correctTitle && correctTitle !== caseData.current_title) {
          // 更新数据库
          await query(
            'UPDATE admission_cases SET title = $1, last_updated = CURRENT_TIMESTAMP WHERE id = $2',
            [correctTitle, caseData.id]
          );
          
          logger.info(`✅ 修复成功: ${correctTitle}`, undefined, 'TITLE_FIXER');
          fixedCount++;
        } else {
          logger.warn(`⚠️  未找到更好的标题: ${caseData.case_url}`, undefined, 'TITLE_FIXER');
        }
        
        // 延迟避免过于频繁的请求
        await new Promise(resolve => setTimeout(resolve, 1500));
        
      } catch (error) {
        logger.error(`❌ 处理案例失败: ${caseData.case_url}`, { error }, 'TITLE_FIXER');
        errorCount++;
      }
    }
    
    logger.info(`修复完成: 成功修复 ${fixedCount} 个，失败 ${errorCount} 个`, undefined, 'TITLE_FIXER');
    
  } catch (error) {
    logger.error('修复title过程中出错', { error }, 'TITLE_FIXER');
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

async function main() {
  await fixExistingTitles();
  process.exit(0);
}

if (require.main === module) {
  main().catch(error => {
    logger.error('脚本运行失败', { error }, 'TITLE_FIXER');
    process.exit(1);
  });
}