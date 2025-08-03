#!/usr/bin/env ts-node

/**
 * 加载5次获取专业列表，然后爬取所有专业的详细信息
 */

import puppeteer, { Browser, Page } from 'puppeteer';
import fs from 'fs';
import path from 'path';

interface MajorBasicInfo {
  id: string;
  title: string;
  university: string;
  detailUrl: string;
  ranking?: any;
  location?: string;
  category?: string;
}

interface MajorDetailInfo extends MajorBasicInfo {
  projectInfo?: any;
  applicationRequirements?: any;
  curriculum?: any;
  additionalInfo?: any;
  metadata?: any;
}

async function scrapeWithTwoLoads() {
  console.log('🚀 开始执行2次加载并爬取所有专业详情...\n');

  let browser: Browser | null = null;
  let page: Page | null = null;
  const allMajors: MajorDetailInfo[] = [];

  try {
    // 启动浏览器
    browser = await puppeteer.launch({
      headless: false, // 设置为false以便观察
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-web-security'
      ],
      defaultViewport: {
        width: 375,
        height: 812,
        isMobile: true,
        hasTouch: true
      }
    });

    page = await browser.newPage();
    
    // 设置移动端用户代理
    await page.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 14_7_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.1.2 Mobile/15E148 Safari/604.1');

    console.log('📱 访问专业列表页面...');
    await page.goto('https://m.compassedu.hk/major/0/1', { 
      waitUntil: 'domcontentloaded',
      timeout: 60000 
    });

    // 等待页面加载
    await new Promise(resolve => setTimeout(resolve, 5000));

    // 获取初始专业数量
    let currentCount = await page.evaluate(() => {
      return document.querySelectorAll('a[href*="/majr/"]').length;
    });
    
    console.log(`📊 初始专业数量: ${currentCount}`);

    // 执行2次加载
    for (let i = 1; i <= 2; i++) {
      console.log(`\n🔄 第 ${i} 次加载...`);
      
      // 尝试调用loadMore函数
      const loadResult = await page.evaluate(() => {
        try {
          if (typeof (window as any).loadMore === 'function') {
            (window as any).loadMore();
            return { success: true, method: 'loadMore函数' };
          } else {
            // 如果没有loadMore函数，尝试滚动触发
            window.scrollTo(0, document.body.scrollHeight);
            window.dispatchEvent(new Event('scroll', { bubbles: true }));
            return { success: true, method: '滚动触发' };
          }
        } catch (error) {
          return { success: false, error: String(error) };
        }
      });

      console.log(`   加载方式: ${loadResult.method}`);
      
      // 等待内容加载
      await new Promise(resolve => setTimeout(resolve, 4000));
      
      // 检查新的专业数量
      const newCount = await page.evaluate(() => {
        return document.querySelectorAll('a[href*="/majr/"]').length;
      });
      
      if (newCount > currentCount) {
        console.log(`   ✅ 成功加载 ${newCount - currentCount} 个新专业 (总数: ${newCount})`);
        currentCount = newCount;
      } else {
        console.log(`   ❌ 无新专业加载 (总数: ${newCount})`);
      }
    }

    console.log(`\n📋 2次加载完成，总共获得 ${currentCount} 个专业`);

    // 提取所有专业的基本信息
    console.log('\n📝 提取专业列表...');
    const majorsList = await page.evaluate(() => {
      const majorsData: any[] = [];
      const majorElements = document.querySelectorAll('a[href*="/majr/"]');
      
      majorElements.forEach((element, index) => {
        try {
          const linkElement = element as HTMLAnchorElement;
          const href = linkElement.getAttribute('href');
          if (!href) return;

          const detailUrl = href.startsWith('http') ? href : `https://m.compassedu.hk${href}`;
          const idMatch = href.match(/\/majr\/(\d+)/);
          const id = idMatch ? idMatch[1] : `major_${index}`;

          const container = linkElement.closest('[class*="item"], [class*="card"], li, .major, .program') || linkElement;
          
          // 提取专业标题
          let title = '';
          const titleSelectors = ['[class*="title"]', '[class*="name"]', 'h1', 'h2', 'h3', 'h4'];
          for (const selector of titleSelectors) {
            const titleEl = container.querySelector(selector);
            if (titleEl && titleEl.textContent?.trim()) {
              title = titleEl.textContent.trim();
              break;
            }
          }
          if (!title) {
            title = linkElement.textContent?.trim() || '';
          }

          // 提取大学名称
          let university = '';
          if (title) {
            const universityPatterns = [
              /^([^·]+)·/,
              /^([^-]+)-/,
              /^([^：]+)：/,
              /^([^:]+):/,
              /^(.*?学院)/,
              /^(.*?大学)/,
              /^(.*?理工)/,
            ];
            
            for (const pattern of universityPatterns) {
              const match = title.match(pattern);
              if (match && match[1]) {
                university = match[1].trim();
                break;
              }
            }
          }

          if (title && detailUrl) {
            majorsData.push({
              id,
              title,
              university: university || '未知大学',
              detailUrl
            });
          }
        } catch (error) {
          console.error('提取专业信息时出错:', error);
        }
      });

      return majorsData;
    });

    console.log(`📊 成功提取 ${majorsList.length} 个专业的基本信息`);

    // 爬取每个专业的详细信息
    console.log('\n🔍 开始爬取专业详情...');
    
    for (let i = 0; i < majorsList.length; i++) {
      const major = majorsList[i];
      console.log(`\n[${i + 1}/${majorsList.length}] 正在处理: ${major.title}`);
      
      try {
        // 导航到详情页
        await page.goto(major.detailUrl, { 
          waitUntil: 'domcontentloaded',
          timeout: 30000 
        });
        
        // 等待页面加载
        await new Promise(resolve => setTimeout(resolve, 3000));
        
        // 滚动加载完整内容
        await page.evaluate(() => {
          window.scrollTo(0, document.body.scrollHeight);
        });
        await new Promise(resolve => setTimeout(resolve, 2000));

        // 提取详细信息
        const detailInfo = await page.evaluate((basic) => {
          const result: any = { ...basic };
          
          result.projectInfo = {};
          result.applicationRequirements = { languageRequirements: [] };
          result.curriculum = { coreSubjects: [], specializations: [] };
          result.additionalInfo = {};

          const pageText = document.body.textContent || '';

          // 辅助函数：通过关键词查找文本
          const findTextByKeywords = (keywords: string[]): string => {
            for (const keyword of keywords) {
              const regex = new RegExp(keyword + '[：:：\\s]*([^\\n\\r]{1,100})', 'i');
              const match = pageText.match(regex);
              if (match && match[1]) {
                return match[1].trim();
              }
            }
            return '';
          };

          // 提取项目信息
          result.projectInfo.direction = findTextByKeywords(['专业方向', '研究方向', '学习方向']);
          result.projectInfo.category = findTextByKeywords(['STEM', '项目类别', '专业类别']);
          result.projectInfo.admissionTime = findTextByKeywords(['入学时间', '开学时间', '入学季']);
          result.projectInfo.duration = findTextByKeywords(['项目时长', '学制', '课程时长']);
          result.projectInfo.tuition = findTextByKeywords(['学费', '费用', '总费用']);

          // 提取申请要求
          result.applicationRequirements.academicRequirements = findTextByKeywords(['学术要求', '申请要求', '入学要求']);
          
          const languageText = findTextByKeywords(['语言要求', '英语要求']);
          if (languageText) {
            const requirements: any[] = [];
            
            const toeflMatch = languageText.match(/TOEFL[：:\s]*(\d+)/i);
            if (toeflMatch) {
              requirements.push({ type: 'TOEFL', required: true, minScore: toeflMatch[1] });
            }
            
            const ieltsMatch = languageText.match(/IELTS[：:\s]*(\d+\.?\d*)/i);
            if (ieltsMatch) {
              requirements.push({ type: 'IELTS', required: true, minScore: ieltsMatch[1] });
            }
            
            const greMatch = languageText.match(/GRE[：:\s]*(\d+)/i);
            if (greMatch) {
              requirements.push({ type: 'GRE', required: true, minScore: greMatch[1] });
            }
            
            const gmatMatch = languageText.match(/GMAT[：:\s]*(\d+)/i);
            if (gmatMatch) {
              requirements.push({ type: 'GMAT', required: true, minScore: gmatMatch[1] });
            }
            
            result.applicationRequirements.languageRequirements = requirements;
          }

          result.applicationRequirements.applicationDeadlines = findTextByKeywords(['申请截止', '截止时间', '申请时间']);

          // 提取课程设置
          const curriculumText = findTextByKeywords(['课程设置', '课程安排', '学习内容']);
          if (curriculumText) {
            result.curriculum.description = curriculumText;
          }

          const specializationText = findTextByKeywords(['细分方向', '专业方向', '研究方向']);
          if (specializationText) {
            const specs = specializationText.split(/[,，、]/).map(s => s.trim()).filter(s => s.length > 0);
            result.curriculum.specializations = specs.slice(0, 5);
          }

          // 提取其他信息
          result.additionalInfo.programDescription = findTextByKeywords(['项目简介', '专业介绍', '项目介绍']);
          result.additionalInfo.careerProspects = findTextByKeywords(['就业前景', '职业发展', '就业方向']);

          // 添加元数据
          result.metadata = {
            scrapedAt: new Date().toISOString(),
            sourceUrl: window.location.href,
            extractionMethod: 'enhanced_scraper_v2'
          };

          return result;
        }, major);

        allMajors.push(detailInfo);
        console.log(`   ✅ 成功提取详情`);
        
        // 延迟避免被反爬虫
        await new Promise(resolve => setTimeout(resolve, 2000));
        
      } catch (error) {
        console.error(`   ❌ 提取失败: ${error}`);
        // 添加基本信息，即使详情提取失败
        allMajors.push({
          ...major,
          metadata: {
            scrapedAt: new Date().toISOString(),
            sourceUrl: major.detailUrl,
            extractionMethod: 'enhanced_scraper_v2',
            error: String(error)
          }
        });
      }
    }

    // 生成文件
    console.log('\n📁 生成输出文件...');
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const outputDir = path.join(__dirname, 'scraped_data');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    // JSON文件
    const jsonFile = path.join(outputDir, `majors_2loads_${timestamp}.json`);
    fs.writeFileSync(jsonFile, JSON.stringify(allMajors, null, 2), 'utf8');
    
    // CSV文件
    const csvFile = path.join(outputDir, `majors_2loads_${timestamp}.csv`);
    const csvHeaders = ['ID', '专业名称', '大学', '详情链接', '专业方向', '项目时长', '学费', '语言要求', '申请截止时间'];
    let csvContent = csvHeaders.join(',') + '\n';
    
    allMajors.forEach(major => {
      const row = [
        major.id || '',
        `"${(major.title || '').replace(/"/g, '""')}"`,
        `"${(major.university || '').replace(/"/g, '""')}"`,
        major.detailUrl || '',
        `"${(major.projectInfo?.direction || '').replace(/"/g, '""')}"`,
        `"${(major.projectInfo?.duration || '').replace(/"/g, '""')}"`,
        `"${(major.projectInfo?.tuition || '').replace(/"/g, '""')}"`,
        `"${(major.applicationRequirements?.languageRequirements?.map((req: any) => `${req.type}:${req.minScore}`).join(';') || '').replace(/"/g, '""')}"`,
        `"${(major.applicationRequirements?.applicationDeadlines || '').replace(/"/g, '""')}"`,
      ];
      csvContent += row.join(',') + '\n';
    });
    
    fs.writeFileSync(csvFile, csvContent, 'utf8');

    // 统计报告
    const reportFile = path.join(outputDir, `report_2loads_${timestamp}.txt`);
    let reportContent = `CompassEdu专业爬取报告 (2次加载)\n`;
    reportContent += `生成时间: ${new Date().toLocaleString('zh-CN')}\n`;
    reportContent += `==========================================\n\n`;
    reportContent += `📊 基本统计:\n`;
    reportContent += `- 加载次数: 2次\n`;
    reportContent += `- 总专业数: ${allMajors.length}\n`;
    reportContent += `- 成功提取详情: ${allMajors.filter(m => !m.metadata?.error).length}\n`;
    reportContent += `- 提取失败: ${allMajors.filter(m => m.metadata?.error).length}\n\n`;

    // 按大学统计
    const universityStats = new Map<string, number>();
    allMajors.forEach(major => {
      const count = universityStats.get(major.university) || 0;
      universityStats.set(major.university, count + 1);
    });
    
    reportContent += `🏫 按大学分组:\n`;
    Array.from(universityStats.entries())
      .sort((a, b) => b[1] - a[1])
      .forEach(([university, count], index) => {
        reportContent += `${index + 1}. ${university}: ${count} 个专业\n`;
      });

    fs.writeFileSync(reportFile, reportContent, 'utf8');

    console.log('\n🎉 爬取完成!');
    console.log(`📊 总共处理 ${allMajors.length} 个专业`);
    console.log(`📁 输出目录: ${outputDir}`);
    console.log(`📄 生成的文件:`);
    console.log(`   - JSON详情: ${path.basename(jsonFile)}`);
    console.log(`   - CSV摘要: ${path.basename(csvFile)}`);
    console.log(`   - 统计报告: ${path.basename(reportFile)}`);

  } catch (error) {
    console.error('❌ 爬取过程中出现错误:', error);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

// 运行爬取
scrapeWithTwoLoads().catch(console.error);