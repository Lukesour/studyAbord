#!/usr/bin/env ts-node

/**
 * 爬取专业详情并生成文件供检查
 * 只爬取前10个专业的详情，生成JSON和CSV文件
 */

import { EnhancedCompassScraper } from './src/utils/enhancedCompassScraper';
import fs from 'fs';
import path from 'path';

async function scrapeAndExport() {
  console.log('🚀 开始爬取专业详情并生成文件...\n');

  const scraper = new EnhancedCompassScraper({
    headless: false, // 设置为false以便观察
    enableResourceBlocking: false, // 确保网站正常加载
    maxRetries: 2,
    delayBetweenRequests: 3000,
    scrollDelay: 4000,
    pageTimeout: 120000
  });

  try {
    console.log('📱 开始访问专业列表页面...');
    
    // 先获取专业列表
    const result = await scraper.scrapeAllMajors();
    
    if (result.success && result.data && result.data.length > 0) {
      console.log(`\n✅ 成功爬取 ${result.data.length} 个专业详情`);
      
      // 生成时间戳
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      
      // 创建输出目录
      const outputDir = path.join(__dirname, 'scraped_data');
      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
      }
      
      // 1. 生成完整的JSON文件
      const jsonFile = path.join(outputDir, `majors_details_${timestamp}.json`);
      fs.writeFileSync(jsonFile, JSON.stringify(result.data, null, 2), 'utf8');
      console.log(`📄 已生成JSON文件: ${jsonFile}`);
      
      // 2. 生成简化的CSV文件
      const csvFile = path.join(outputDir, `majors_summary_${timestamp}.csv`);
      const csvHeaders = [
        'ID',
        '专业名称',
        '大学',
        '详情链接',
        '专业方向',
        '项目类别',
        '入学时间',
        '项目时长',
        '学费',
        '平均GPA',
        '学术要求',
        '语言要求',
        '申请截止时间',
        '核心课程',
        '细分方向',
        '项目描述'
      ];
      
      let csvContent = csvHeaders.join(',') + '\n';
      
      result.data.forEach(major => {
        const row = [
          major.id || '',
          `"${(major.title || '').replace(/"/g, '""')}"`,
          `"${(major.university || '').replace(/"/g, '""')}"`,
          major.detailUrl || '',
          `"${(major.projectInfo?.direction || '').replace(/"/g, '""')}"`,
          `"${(major.projectInfo?.category || '').replace(/"/g, '""')}"`,
          `"${(major.projectInfo?.admissionTime || '').replace(/"/g, '""')}"`,
          `"${(major.projectInfo?.duration || '').replace(/"/g, '""')}"`,
          `"${(major.projectInfo?.tuition || '').replace(/"/g, '""')}"`,
          major.projectInfo?.averageGPA || '',
          `"${(major.applicationRequirements?.academicRequirements || '').replace(/"/g, '""')}"`,
          `"${(major.applicationRequirements?.languageRequirements?.map(req => `${req.type}:${req.minScore}`).join(';') || '').replace(/"/g, '""')}"`,
          `"${(major.applicationRequirements?.applicationDeadlines || '').replace(/"/g, '""')}"`,
          `"${(major.curriculum?.coreSubjects?.join(';') || '').replace(/"/g, '""')}"`,
          `"${(major.curriculum?.specializations?.join(';') || '').replace(/"/g, '""')}"`,
          `"${(major.additionalInfo?.programDescription || '').replace(/"/g, '""').substring(0, 200)}"` // 限制长度
        ];
        csvContent += row.join(',') + '\n';
      });
      
      fs.writeFileSync(csvFile, csvContent, 'utf8');
      console.log(`📊 已生成CSV文件: ${csvFile}`);
      
      // 3. 生成统计报告
      const reportFile = path.join(outputDir, `scraping_report_${timestamp}.txt`);
      let reportContent = `CompassEdu专业爬取报告\n`;
      reportContent += `生成时间: ${new Date().toLocaleString('zh-CN')}\n`;
      reportContent += `==========================================\n\n`;
      
      reportContent += `📊 基本统计:\n`;
      reportContent += `- 总专业数: ${result.data.length}\n`;
      reportContent += `- 爬取耗时: ${Math.round(result.duration / 1000)} 秒\n`;
      reportContent += `- 失败数量: ${result.failedUrls.length}\n\n`;
      
      // 按大学统计
      const universityStats = new Map<string, number>();
      result.data.forEach(major => {
        const count = universityStats.get(major.university) || 0;
        universityStats.set(major.university, count + 1);
      });
      
      reportContent += `🏫 按大学分组 (前20名):\n`;
      Array.from(universityStats.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 20)
        .forEach(([university, count], index) => {
          reportContent += `${index + 1}. ${university}: ${count} 个专业\n`;
        });
      
      // 按专业类别统计
      const categoryStats = new Map<string, number>();
      result.data.forEach(major => {
        const category = major.projectInfo?.category || major.category || '未分类';
        const count = categoryStats.get(category) || 0;
        categoryStats.set(category, count + 1);
      });
      
      reportContent += `\n📚 按专业类别分组:\n`;
      Array.from(categoryStats.entries())
        .sort((a, b) => b[1] - a[1])
        .forEach(([category, count], index) => {
          reportContent += `${index + 1}. ${category}: ${count} 个专业\n`;
        });
      
      // 数据质量分析
      reportContent += `\n📈 数据质量分析:\n`;
      const hasProjectInfo = result.data.filter(m => m.projectInfo && Object.keys(m.projectInfo).length > 0).length;
      const hasApplicationReq = result.data.filter(m => m.applicationRequirements && Object.keys(m.applicationRequirements).length > 0).length;
      const hasCurriculum = result.data.filter(m => m.curriculum && Object.keys(m.curriculum).length > 0).length;
      const hasAdditionalInfo = result.data.filter(m => m.additionalInfo && Object.keys(m.additionalInfo).length > 0).length;
      
      reportContent += `- 包含项目信息: ${hasProjectInfo}/${result.data.length} (${Math.round(hasProjectInfo/result.data.length*100)}%)\n`;
      reportContent += `- 包含申请要求: ${hasApplicationReq}/${result.data.length} (${Math.round(hasApplicationReq/result.data.length*100)}%)\n`;
      reportContent += `- 包含课程信息: ${hasCurriculum}/${result.data.length} (${Math.round(hasCurriculum/result.data.length*100)}%)\n`;
      reportContent += `- 包含额外信息: ${hasAdditionalInfo}/${result.data.length} (${Math.round(hasAdditionalInfo/result.data.length*100)}%)\n`;
      
      // 示例专业详情
      reportContent += `\n📋 示例专业详情 (前3个):\n`;
      result.data.slice(0, 3).forEach((major, index) => {
        reportContent += `\n${index + 1}. ${major.title} - ${major.university}\n`;
        reportContent += `   详情链接: ${major.detailUrl}\n`;
        if (major.projectInfo?.direction) reportContent += `   专业方向: ${major.projectInfo.direction}\n`;
        if (major.projectInfo?.duration) reportContent += `   项目时长: ${major.projectInfo.duration}\n`;
        if (major.projectInfo?.tuition) reportContent += `   学费: ${major.projectInfo.tuition}\n`;
        if (major.applicationRequirements?.languageRequirements?.length) {
          reportContent += `   语言要求: ${major.applicationRequirements.languageRequirements.map(req => `${req.type}:${req.minScore}`).join(', ')}\n`;
        }
      });
      
      if (result.failedUrls.length > 0) {
        reportContent += `\n❌ 失败的URL:\n`;
        result.failedUrls.forEach((url, index) => {
          reportContent += `${index + 1}. ${url}\n`;
        });
      }
      
      fs.writeFileSync(reportFile, reportContent, 'utf8');
      console.log(`📋 已生成报告文件: ${reportFile}`);
      
      console.log('\n🎉 文件生成完成!');
      console.log(`📁 输出目录: ${outputDir}`);
      console.log(`📄 生成的文件:`);
      console.log(`   - JSON详情: ${path.basename(jsonFile)}`);
      console.log(`   - CSV摘要: ${path.basename(csvFile)}`);
      console.log(`   - 统计报告: ${path.basename(reportFile)}`);
      
    } else {
      console.log('❌ 爬取失败:', result.error);
      if (result.failedUrls.length > 0) {
        console.log('失败的URL:', result.failedUrls);
      }
    }
    
  } catch (error) {
    console.error('❌ 爬取过程中出现错误:', error);
  } finally {
    await scraper.stop();
  }
}

// 运行爬取和导出
scrapeAndExport().catch(console.error);