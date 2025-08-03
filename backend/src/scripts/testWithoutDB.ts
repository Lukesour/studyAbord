import { CompassEduScraper } from '../utils/compassScraper';
import dotenv from 'dotenv';

// 加载环境变量
dotenv.config();

async function testWithoutDB() {
  console.log('🚀 CompassEdu爬虫测试 (无数据库版本)');
  console.log('='.repeat(50));
  
  try {
    // 创建爬虫实例 - 使用可视化模式便于观察
    console.log('🕷️  创建爬虫实例...');
    const scraper = new CompassEduScraper({
      headless: false,        // 可视化模式
      maxRetries: 2,          // 最大重试2次
      delayBetweenRequests: 4000,  // 4秒延迟
      scrollDelay: 2000,      // 2秒滚动延迟
      pageTimeout: 45000      // 45秒超时
    });
    console.log('✅ 爬虫实例创建成功\n');

    // 开始爬取
    console.log('🔍 开始爬取专业信息...');
    console.log('注意：这将爬取所有可用的专业信息\n');
    
    const result = await scraper.scrapeAllMajors();

    // 显示结果
    console.log('\n📈 爬取结果统计:');
    console.log('='.repeat(30));
    console.log(`✅ 成功爬取: ${result.totalScraped} 个专业`);
    console.log(`❌ 失败数量: ${result.failedUrls.length} 个`);
    console.log(`⏱️  总耗时: ${Math.round(result.duration / 1000)} 秒`);
    
    if (result.error) {
      console.log(`🚨 错误信息: ${result.error}`);
    }

    if (result.failedUrls.length > 0) {
      console.log('\n失败的URL:');
      result.failedUrls.slice(0, 5).forEach(url => console.log(`- ${url}`));
      if (result.failedUrls.length > 5) {
        console.log(`... 还有 ${result.failedUrls.length - 5} 个失败的URL`);
      }
    }

    // 显示前3个专业的详细信息
    if (result.success && result.data && result.data.length > 0) {
      console.log('\n📋 前3个专业的详细信息:');
      console.log('='.repeat(50));
      
      const sampleMajors = result.data.slice(0, 3);
      sampleMajors.forEach((major, index) => {
        console.log(`\n${index + 1}. ${major.title}`);
        console.log(`   🏫 大学: ${major.university}`);
        console.log(`   💰 学费: ${major.projectInfo?.tuition || '未提取到'}`);
        console.log(`   ⏰ 时长: ${major.projectInfo?.duration || '未提取到'}`);
        console.log(`   📅 入学时间: ${major.projectInfo?.admissionTime || '未提取到'}`);
        console.log(`   📊 GPA要求: ${major.projectInfo?.averageGPA || '未提取到'}`);
        console.log(`   🗣️ 语言要求: ${major.applicationRequirements?.languageRequirements || '未提取到'}`);
        console.log(`   📝 项目类别: ${major.projectInfo?.category || '未提取到'}`);
        console.log(`   📊 QS排名: ${major.ranking?.qs || '未知'}`);
        console.log(`   🌍 位置: ${major.location || '未知'}`);
        console.log(`   🔗 源链接: ${major.metadata?.sourceUrl}`);
        
        if (major.additionalInfo?.programDescription) {
          console.log(`   📖 项目描述: ${major.additionalInfo.programDescription.substring(0, 100)}...`);
        }
      });

      // 保存数据到JSON文件
      console.log('\n💾 保存数据到JSON文件...');
      const fs = require('fs');
      const outputData = {
        timestamp: new Date().toISOString(),
        totalScraped: result.totalScraped,
        failedCount: result.failedUrls.length,
        duration: result.duration,
        majors: result.data
      };
      
      fs.writeFileSync('scraped_majors.json', JSON.stringify(outputData, null, 2));
      console.log('✅ 数据已保存到 scraped_majors.json');

      // 显示一些统计信息
      console.log('\n📊 数据统计:');
      console.log(`总专业数: ${result.data.length}`);
      
      const universities = [...new Set(result.data.map(m => m.university))];
      console.log(`涉及大学: ${universities.length} 所`);
      
      const withTuition = result.data.filter(m => m.projectInfo?.tuition).length;
      console.log(`有学费信息: ${withTuition} 个`);
      
      const withGPA = result.data.filter(m => m.projectInfo?.averageGPA).length;
      console.log(`有GPA要求: ${withGPA} 个`);
      
      const withLanguage = result.data.filter(m => m.applicationRequirements?.languageRequirements).length;
      console.log(`有语言要求: ${withLanguage} 个`);

      const top50 = result.data.filter(m => m.ranking?.qs && m.ranking.qs <= 50).length;
      console.log(`Top 50大学专业: ${top50} 个`);

    } else {
      console.log('❌ 没有成功爬取到数据');
    }

  } catch (error) {
    console.error('🚨 测试过程中出现错误:', error);
  } finally {
    console.log('\n✨ 测试完成！');
    process.exit(0);
  }
}

// 运行测试
testWithoutDB().catch(console.error);