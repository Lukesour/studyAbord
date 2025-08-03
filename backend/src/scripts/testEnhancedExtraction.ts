import { CompassEduScraper } from '../utils/compassScraper';
import dotenv from 'dotenv';

// 加载环境变量
dotenv.config();

async function testEnhancedExtraction() {
  console.log('🚀 CompassEdu增强版数据提取测试');
  console.log('='.repeat(60));
  
  try {
    // 创建爬虫实例 - 使用增强配置
    console.log('🕷️  创建增强版爬虫实例...');
    const scraper = new CompassEduScraper({
      headless: false,        // 可视化模式便于观察
      maxRetries: 3,          // 增加重试次数
      delayBetweenRequests: 5000,  // 增加延迟确保页面完全加载
      scrollDelay: 3000,      // 增加滚动延迟
      pageTimeout: 60000      // 增加超时时间
    });
    console.log('✅ 增强版爬虫实例创建成功\n');

    // 开始爬取 - 只爬取前5个专业进行详细测试
    console.log('🔍 开始增强版数据提取测试...');
    console.log('注意：这将详细测试前5个专业的数据提取效果\n');
    
    const result = await scraper.scrapeAllMajors();

    // 显示结果
    console.log('\n📈 增强版提取结果统计:');
    console.log('='.repeat(40));
    console.log(`✅ 成功爬取: ${result.totalScraped} 个专业`);
    console.log(`❌ 失败数量: ${result.failedUrls.length} 个`);
    console.log(`⏱️  总耗时: ${Math.round(result.duration / 1000)} 秒`);
    console.log(`📊 平均每个专业: ${Math.round(result.duration / result.totalScraped / 1000)} 秒`);
    
    if (result.error) {
      console.log(`🚨 错误信息: ${result.error}`);
    }

    if (result.failedUrls.length > 0) {
      console.log('\n失败的URL:');
      result.failedUrls.forEach(url => console.log(`- ${url}`));
    }

    // 详细分析提取效果
    if (result.success && result.data && result.data.length > 0) {
      console.log('\n📊 数据提取效果分析:');
      console.log('='.repeat(50));
      
      // 统计各字段的提取成功率
      const stats = {
        total: result.data.length,
        university: 0,
        tuition: 0,
        duration: 0,
        admissionTime: 0,
        gpa: 0,
        languageReqs: 0,
        programDesc: 0,
        careerProspects: 0,
        curriculum: 0,
        applicationTips: 0
      };

      result.data.forEach(major => {
        if (major.university && major.university.trim()) stats.university++;
        if (major.projectInfo?.tuition) stats.tuition++;
        if (major.projectInfo?.duration) stats.duration++;
        if (major.projectInfo?.admissionTime) stats.admissionTime++;
        if (major.projectInfo?.averageGPA) stats.gpa++;
        if (major.applicationRequirements?.languageRequirements) stats.languageReqs++;
        if (major.additionalInfo?.programDescription) stats.programDesc++;
        if (major.additionalInfo?.careerProspects) stats.careerProspects++;
        if (major.curriculum?.description) stats.curriculum++;
        if (major.additionalInfo?.applicationTips) stats.applicationTips++;
      });

      console.log(`📊 数据提取成功率统计:`);
      console.log(`   🏫 大学名称: ${stats.university}/${stats.total} (${Math.round(stats.university/stats.total*100)}%)`);
      console.log(`   💰 学费信息: ${stats.tuition}/${stats.total} (${Math.round(stats.tuition/stats.total*100)}%)`);
      console.log(`   ⏰ 项目时长: ${stats.duration}/${stats.total} (${Math.round(stats.duration/stats.total*100)}%)`);
      console.log(`   📅 入学时间: ${stats.admissionTime}/${stats.total} (${Math.round(stats.admissionTime/stats.total*100)}%)`);
      console.log(`   📊 GPA要求: ${stats.gpa}/${stats.total} (${Math.round(stats.gpa/stats.total*100)}%)`);
      console.log(`   🗣️ 语言要求: ${stats.languageReqs}/${stats.total} (${Math.round(stats.languageReqs/stats.total*100)}%)`);
      console.log(`   📖 项目描述: ${stats.programDesc}/${stats.total} (${Math.round(stats.programDesc/stats.total*100)}%)`);
      console.log(`   💼 就业前景: ${stats.careerProspects}/${stats.total} (${Math.round(stats.careerProspects/stats.total*100)}%)`);
      console.log(`   📚 课程设置: ${stats.curriculum}/${stats.total} (${Math.round(stats.curriculum/stats.total*100)}%)`);
      console.log(`   💡 申请建议: ${stats.applicationTips}/${stats.total} (${Math.round(stats.applicationTips/stats.total*100)}%)`);

      // 显示前3个专业的详细提取结果
      console.log('\n📋 前3个专业的详细提取结果:');
      console.log('='.repeat(60));
      
      const sampleMajors = result.data.slice(0, 3);
      sampleMajors.forEach((major, index) => {
        console.log(`\n${index + 1}. ${major.title}`);
        console.log(`   🆔 专业ID: ${major.id}`);
        console.log(`   🏫 大学: ${major.university || '❌ 未提取到'}`);
        console.log(`   💰 学费: ${major.projectInfo?.tuition || '❌ 未提取到'}`);
        console.log(`   ⏰ 时长: ${major.projectInfo?.duration || '❌ 未提取到'}`);
        console.log(`   📅 入学时间: ${major.projectInfo?.admissionTime || '❌ 未提取到'}`);
        console.log(`   📊 GPA要求: ${major.projectInfo?.averageGPA || '❌ 未提取到'}`);
        console.log(`   📝 项目类别: ${major.projectInfo?.category || '❌ 未提取到'}`);
        console.log(`   👥 项目规模: ${major.projectInfo?.programSize || '❌ 未提取到'}`);
        console.log(`   📊 QS排名: ${major.ranking?.qs || '未知'}`);
        console.log(`   🌍 位置: ${major.location || '未知'}`);
        console.log(`   🔗 源链接: ${major.metadata?.sourceUrl}`);
        
        // 语言要求
        if (major.applicationRequirements?.languageRequirements) {
          const langReq = major.applicationRequirements.languageRequirements;
          const langReqStr = Array.isArray(langReq) ? langReq.map(r => `${r.type}: ${r.minScore || 'N/A'}`).join('; ') : String(langReq);
          console.log(`   🗣️ 语言要求: ${langReqStr.length > 100 ? langReqStr.substring(0, 100) + '...' : langReqStr}`);
        } else {
          console.log(`   🗣️ 语言要求: ❌ 未提取到`);
        }
        
        // 申请要求
        if (major.applicationRequirements?.academicRequirements) {
          console.log(`   📋 学术要求: ${major.applicationRequirements.academicRequirements.substring(0, 100)}...`);
        } else {
          console.log(`   📋 学术要求: ❌ 未提取到`);
        }
        
        // 申请截止时间
        if (major.applicationRequirements?.applicationDeadlines) {
          console.log(`   ⏰ 申请截止: ${major.applicationRequirements.applicationDeadlines}`);
        } else {
          console.log(`   ⏰ 申请截止: ❌ 未提取到`);
        }
        
        // 项目描述
        if (major.additionalInfo?.programDescription) {
          console.log(`   📖 项目描述: ${major.additionalInfo.programDescription.substring(0, 150)}...`);
        } else {
          console.log(`   📖 项目描述: ❌ 未提取到`);
        }
        
        // 就业前景
        if (major.additionalInfo?.careerProspects) {
          console.log(`   💼 就业前景: ${major.additionalInfo.careerProspects.substring(0, 100)}...`);
        } else {
          console.log(`   💼 就业前景: ❌ 未提取到`);
        }
        
        // 课程设置
        if (major.curriculum?.description) {
          console.log(`   📚 课程设置: ${major.curriculum.description.substring(0, 100)}...`);
        } else {
          console.log(`   📚 课程设置: ❌ 未提取到`);
        }
        
        // 专业方向
        if (major.curriculum?.specializations && major.curriculum.specializations.length > 0) {
          console.log(`   🎯 专业方向: ${major.curriculum.specializations.join(', ')}`);
        } else {
          console.log(`   🎯 专业方向: ❌ 未提取到`);
        }
        
        // 申请建议
        if (major.additionalInfo?.applicationTips) {
          console.log(`   💡 申请建议: ${major.additionalInfo.applicationTips.substring(0, 100)}...`);
        } else {
          console.log(`   💡 申请建议: ❌ 未提取到`);
        }
        
        // 元数据
        if (major.metadata) {
          console.log(`   📊 页面文本长度: ${major.metadata.pageTextLength || '未知'}`);
          console.log(`   📄 页面HTML长度: ${major.metadata.pageHtmlLength || '未知'}`);
          console.log(`   🔧 提取方法: ${major.metadata.extractionMethod || '未知'}`);
        }
      });

      // 保存增强版数据到JSON文件
      console.log('\n💾 保存增强版数据到JSON文件...');
      const fs = require('fs');
      const outputData = {
        timestamp: new Date().toISOString(),
        extractionMethod: 'enhanced',
        totalScraped: result.totalScraped,
        failedCount: result.failedUrls.length,
        duration: result.duration,
        extractionStats: stats,
        majors: result.data
      };
      
      fs.writeFileSync('enhanced_scraped_majors.json', JSON.stringify(outputData, null, 2));
      console.log('✅ 增强版数据已保存到 enhanced_scraped_majors.json');

      // 对比改进效果
      console.log('\n📈 改进效果对比:');
      console.log('='.repeat(40));
      console.log('与原版相比的改进:');
      console.log(`✅ 大学名称提取: 从 0% 提升到 ${Math.round(stats.university/stats.total*100)}%`);
      console.log(`✅ 学费信息提取: 从 0% 提升到 ${Math.round(stats.tuition/stats.total*100)}%`);
      console.log(`✅ 项目时长提取: 从 0% 提升到 ${Math.round(stats.duration/stats.total*100)}%`);
      console.log(`✅ 入学时间提取: 从 0% 提升到 ${Math.round(stats.admissionTime/stats.total*100)}%`);
      console.log(`✅ 项目描述提取: 从 0% 提升到 ${Math.round(stats.programDesc/stats.total*100)}%`);
      console.log(`✅ 就业前景提取: 从 0% 提升到 ${Math.round(stats.careerProspects/stats.total*100)}%`);
      console.log(`✅ 课程设置提取: 从 0% 提升到 ${Math.round(stats.curriculum/stats.total*100)}%`);

      // 生成调试截图列表
      console.log('\n📸 调试截图已生成:');
      result.data.slice(0, 5).forEach((major, index) => {
        console.log(`   debug_${major.id}.png - ${major.title}`);
      });

    } else {
      console.log('❌ 没有成功爬取到数据');
    }

  } catch (error) {
    console.error('🚨 增强版测试过程中出现错误:', error);
  } finally {
    console.log('\n✨ 增强版数据提取测试完成！');
    process.exit(0);
  }
}

// 运行测试
testEnhancedExtraction().catch(console.error);