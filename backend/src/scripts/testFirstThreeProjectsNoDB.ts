import dotenv from 'dotenv';
import { EnhancedCompassEduScraper } from '../utils/enhancedCompassScraper';
import { logger } from '../utils/logger';

// 加载环境变量
dotenv.config();

/**
 * 测试抓取前三个项目（不连接数据库）
 */
async function testFirstThreeProjectsNoDB() {
  let scraper: EnhancedCompassEduScraper | null = null;
  
  try {
    console.log('🚀 开始测试抓取前三个CompassEdu项目（无数据库模式）');
    console.log('='.repeat(60));
    
    // 创建爬虫实例（测试配置）
    console.log('\n🕷️ 创建增强版爬虫实例...');
    scraper = new EnhancedCompassEduScraper({
      headless: false, // 显示浏览器便于观察
      maxRetries: 2,
      delayBetweenRequests: 3000, // 增加延迟避免被封
      scrollDelay: 2000,
      maxScrollAttempts: 5, // 限制滚动次数
      scrollWaitTime: 3000,
      detailPageWaitTime: 4000,
      maxMajorsToScrape: 3 // 只抓取前3个项目
    });
    
    console.log('⚙️ 配置参数:');
    console.log('- 显示浏览器: 是');
    console.log('- 最大抓取数量: 3个项目');
    console.log('- 请求延迟: 3秒');
    console.log('- 详情页等待: 4秒');
    console.log('- 数据库模式: 关闭');
    
    // 开始爬取
    console.log('\n🔍 开始爬取前三个项目...');
    const startTime = Date.now();
    
    const result = await scraper.scrapeAllMajors();
    
    const duration = Date.now() - startTime;
    console.log(`\n⏱️ 爬取完成，总耗时: ${Math.round(duration / 1000)}秒`);
    
    // 显示爬取结果
    if (result.success && result.data && result.data.length > 0) {
      console.log(`\n📈 爬取结果统计:`);
      console.log(`- 成功爬取项目数量: ${result.totalScraped}`);
      console.log(`- 失败URL数量: ${result.failedUrls.length}`);
      
      if (result.failedUrls.length > 0) {
        console.log(`\n❌ 失败的URL:`);
        result.failedUrls.forEach((url, index) => {
          console.log(`${index + 1}. ${url}`);
        });
      }
      
      // 详细展示每个项目的数据
      console.log(`\n📚 详细项目信息:`);
      console.log('='.repeat(80));
      
      result.data.forEach((major, index) => {
        console.log(`\n🎓 项目 ${index + 1}: ${major.title}`);
        console.log('-'.repeat(60));
        
        // 基本信息
        console.log(`📍 基本信息:`);
        console.log(`   大学: ${major.university}`);
        console.log(`   项目ID: ${major.id}`);
        console.log(`   详情页: ${major.detailUrl}`);
        if (major.location) console.log(`   位置: ${major.location}`);
        if (major.category) console.log(`   类别: ${major.category}`);
        
        // 排名信息
        if (major.ranking && Object.keys(major.ranking).length > 0) {
          console.log(`\n🏆 大学排名:`);
          if (major.ranking.qs) console.log(`   QS排名: ${major.ranking.qs}`);
          if (major.ranking.times) console.log(`   Times排名: ${major.ranking.times}`);
          if (major.ranking.usNews) console.log(`   US News排名: ${major.ranking.usNews}`);
        }
        
        // 项目信息
        if (major.projectInfo && Object.keys(major.projectInfo).length > 0) {
          console.log(`\n📋 项目信息:`);
          if (major.projectInfo.direction) console.log(`   专业方向: ${major.projectInfo.direction}`);
          if (major.projectInfo.category) console.log(`   项目类别: ${major.projectInfo.category}`);
          if (major.projectInfo.admissionTime) console.log(`   入学时间: ${major.projectInfo.admissionTime}`);
          if (major.projectInfo.duration) console.log(`   项目时长: ${major.projectInfo.duration}`);
          if (major.projectInfo.tuition) console.log(`   项目学费: ${major.projectInfo.tuition}`);
          if (major.projectInfo.programSize) console.log(`   项目规模: ${major.projectInfo.programSize}人`);
          if (major.projectInfo.averageGPA) console.log(`   平均GPA: ${major.projectInfo.averageGPA}`);
          if (major.projectInfo.internationalStudents) console.log(`   国际学生比例: ${major.projectInfo.internationalStudents}`);
          if (major.projectInfo.genderRatio) console.log(`   男女比例: ${major.projectInfo.genderRatio}`);
          if (major.projectInfo.employmentRate) console.log(`   就业率: ${major.projectInfo.employmentRate}`);
          if (major.projectInfo.averageSalary) console.log(`   平均薪资: ${major.projectInfo.averageSalary}`);
        }
        
        // 申请要求
        if (major.applicationRequirements && Object.keys(major.applicationRequirements).length > 0) {
          console.log(`\n📝 申请要求:`);
          if (major.applicationRequirements.academicRequirements) {
            const academicReq = major.applicationRequirements.academicRequirements.toString();
            console.log(`   学术要求: ${academicReq.substring(0, 100)}${academicReq.length > 100 ? '...' : ''}`);
          }
          if (major.applicationRequirements.languageRequirements) {
            const langReq = major.applicationRequirements.languageRequirements.toString();
            console.log(`   语言要求: ${langReq.substring(0, 100)}${langReq.length > 100 ? '...' : ''}`);
          }
          if (major.applicationRequirements.applicationDeadlines) {
            console.log(`   申请截止时间: ${major.applicationRequirements.applicationDeadlines}`);
          }
        }
        
        // 课程设置
        if (major.curriculum && Object.keys(major.curriculum).length > 0) {
          console.log(`\n📚 课程设置:`);
          if (major.curriculum.description) {
            console.log(`   课程描述: ${major.curriculum.description.substring(0, 150)}${major.curriculum.description.length > 150 ? '...' : ''}`);
          }
          if (major.curriculum.specializations && major.curriculum.specializations.length > 0) {
            console.log(`   细分方向: ${major.curriculum.specializations.join(', ')}`);
          }
          if (major.curriculum.coreSubjects && major.curriculum.coreSubjects.length > 0) {
            console.log(`   核心课程: ${major.curriculum.coreSubjects.join(', ')}`);
          }
        }
        
        // 其他信息
        if (major.additionalInfo && Object.keys(major.additionalInfo).length > 0) {
          console.log(`\n💡 其他信息:`);
          if (major.additionalInfo.programDescription) {
            console.log(`   项目描述: ${major.additionalInfo.programDescription.substring(0, 150)}${major.additionalInfo.programDescription.length > 150 ? '...' : ''}`);
          }
          if (major.additionalInfo.careerProspects) {
            console.log(`   就业前景: ${major.additionalInfo.careerProspects.substring(0, 100)}${major.additionalInfo.careerProspects.length > 100 ? '...' : ''}`);
          }
        }
        
        // 元数据
        console.log(`\n🔍 爬取信息:`);
        console.log(`   爬取时间: ${major.metadata.scrapedAt}`);
        console.log(`   数据来源: ${major.metadata.sourceUrl}`);
        console.log(`   提取方法: ${major.metadata.extractionMethod || 'enhanced'}`);
        if (major.metadata.pageTextLength) console.log(`   页面文本长度: ${major.metadata.pageTextLength} 字符`);
        if (major.metadata.pageHtmlLength) console.log(`   页面HTML长度: ${major.metadata.pageHtmlLength} 字符`);
        
        console.log('\n' + '='.repeat(80));
      });
      
      // 数据质量分析
      console.log(`\n📊 数据质量分析:`);
      let completeProjects = 0;
      let hasProjectInfo = 0;
      let hasApplicationReq = 0;
      let hasCurriculum = 0;
      
      result.data.forEach(major => {
        let completeness = 0;
        if (major.projectInfo && Object.keys(major.projectInfo).length > 0) {
          hasProjectInfo++;
          completeness += 25;
        }
        if (major.applicationRequirements && Object.keys(major.applicationRequirements).length > 0) {
          hasApplicationReq++;
          completeness += 25;
        }
        if (major.curriculum && Object.keys(major.curriculum).length > 0) {
          hasCurriculum++;
          completeness += 25;
        }
        if (major.additionalInfo && Object.keys(major.additionalInfo).length > 0) {
          completeness += 25;
        }
        if (completeness >= 75) completeProjects++;
      });
      
      console.log(`- 数据完整项目: ${completeProjects}/${result.data.length} (${Math.round(completeProjects/result.data.length*100)}%)`);
      console.log(`- 包含项目信息: ${hasProjectInfo}/${result.data.length} (${Math.round(hasProjectInfo/result.data.length*100)}%)`);
      console.log(`- 包含申请要求: ${hasApplicationReq}/${result.data.length} (${Math.round(hasApplicationReq/result.data.length*100)}%)`);
      console.log(`- 包含课程设置: ${hasCurriculum}/${result.data.length} (${Math.round(hasCurriculum/result.data.length*100)}%)`);
      
      // 保存到文件
      const fs = require('fs');
      const path = require('path');
      const outputDir = path.join(__dirname, '../data/compassedu');
      
      // 确保目录存在
      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
      }
      
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const outputFile = path.join(outputDir, `first-three-projects-${timestamp}.json`);
      
      fs.writeFileSync(outputFile, JSON.stringify({
        timestamp: new Date().toISOString(),
        totalScraped: result.totalScraped,
        failedUrls: result.failedUrls,
        duration: duration,
        projects: result.data
      }, null, 2));
      
      console.log(`\n💾 数据已保存到文件: ${outputFile}`);
      
      // 简化的JSON格式输出（便于查看）
      console.log(`\n📋 简化数据摘要:`);
      console.log('='.repeat(60));
      result.data.forEach((major, index) => {
        console.log(`${index + 1}. ${major.title}`);
        console.log(`   大学: ${major.university}`);
        console.log(`   学费: ${major.projectInfo?.tuition || '未知'}`);
        console.log(`   时长: ${major.projectInfo?.duration || '未知'}`);
        console.log(`   入学: ${major.projectInfo?.admissionTime || '未知'}`);
        console.log(`   链接: ${major.detailUrl}`);
        console.log('');
      });
      
    } else {
      console.error('\n❌ 爬取失败:', result.error);
      if (result.failedUrls.length > 0) {
        console.log('失败的URL:', result.failedUrls);
      }
    }
    
  } catch (error) {
    console.error('\n💥 测试过程中出现错误:', error);
  } finally {
    // 清理资源
    if (scraper) {
      await scraper.stop();
      console.log('\n🔧 爬虫已停止');
    }
    
    console.log('\n🏁 测试完成');
    console.log('='.repeat(60));
    process.exit(0);
  }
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

// 如果直接运行此脚本
if (require.main === module) {
  testFirstThreeProjectsNoDB().catch(console.error);
}

export { testFirstThreeProjectsNoDB };