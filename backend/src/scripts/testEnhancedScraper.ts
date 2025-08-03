import { EnhancedCompassScraper } from '../utils/enhancedCompassScraper';
import { universityDataService } from '../services/universityDataService';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

// 加载环境变量
dotenv.config();

/**
 * 测试增强版爬虫
 */
async function testEnhancedScraper() {
  console.log('开始测试增强版CompassEdu爬虫...');
  
  try {
    // 连接数据库
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/studyabroad';
    await mongoose.connect(mongoURI);
    console.log('数据库连接成功');

    // 创建爬虫实例
    const scraper = new EnhancedCompassScraper({
      headless: false, // 设为false以便观察爬取过程
      maxRetries: 2,
      delayBetweenRequests: 2000,
      scrollDelay: 1500
    });

    console.log('开始爬取专业信息...');
    const startTime = Date.now();
    
    // 执行爬取
    const result = await scraper.scrapeAllMajors();
    
    const duration = Date.now() - startTime;
    console.log(`爬取完成，耗时: ${Math.round(duration / 1000)}秒`);
    
    if (result.success && result.data) {
      console.log(`成功爬取 ${result.data.length} 个专业信息`);
      console.log(`失败 ${result.failedUrls.length} 个专业`);
      
      if (result.data.length > 0) {
        console.log('\n开始保存数据到数据库...');
        
        // 保存数据
        const saveResult = await universityDataService.saveMajorsBatch(result.data);
        
        console.log('数据保存结果:');
        console.log(`- 成功保存: ${saveResult.successCount} 个专业`);
        console.log(`- 保存失败: ${saveResult.failedCount} 个专业`);
        console.log(`- 涉及大学: ${saveResult.universities.length} 所`);
        console.log(`- 大学列表: ${saveResult.universities.join(', ')}`);
        
        if (saveResult.errors.length > 0) {
          console.log('\n保存错误:');
          saveResult.errors.forEach(error => console.log(`  - ${error}`));
        }
        
        // 获取统计信息
        console.log('\n获取数据统计...');
        const stats = await universityDataService.getDataStatistics();
        console.log('数据统计:');
        console.log(`- 总大学数: ${stats.overview.totalUniversities}`);
        console.log(`- 总专业数: ${stats.overview.totalMajors}`);
        console.log(`- 平均每校专业数: ${stats.overview.averageMajorsPerUniversity}`);
        
        console.log('\n按国家分布:');
        stats.universitiesByCountry.forEach((item: any) => {
          console.log(`  - ${item._id}: ${item.count} 所大学`);
        });
        
        console.log('\n专业数量最多的大学:');
        stats.topUniversitiesByMajorCount.forEach((uni: any, index: number) => {
          console.log(`  ${index + 1}. ${uni.info.name}: ${uni.stats.totalMajors} 个专业 (QS排名: ${uni.info.ranking?.qs || 'N/A'})`);
        });
        
        console.log('\n按专业类别分布:');
        stats.majorsByCategory.forEach((item: any) => {
          console.log(`  - ${item._id || '未分类'}: ${item.count} 个专业`);
        });
      }
    } else {
      console.error('爬取失败:', result.error);
    }

  } catch (error) {
    console.error('测试过程中出现错误:', error);
  } finally {
    // 关闭数据库连接
    await mongoose.disconnect();
    console.log('\n测试完成，数据库连接已关闭');
  }
}

/**
 * 测试单个专业页面爬取
 */
async function testSingleMajor() {
  console.log('测试单个专业页面爬取...');
  
  const testUrl = 'https://m.compassedu.hk/majr/65569'; // 麻省理工学院金融硕士
  
  try {
    const scraper = new EnhancedCompassScraper({
      headless: false,
      maxRetries: 1,
      delayBetweenRequests: 1000
    });

    // 这里需要实现单个专业测试的逻辑
    console.log(`测试URL: ${testUrl}`);
    console.log('单个专业测试功能待实现...');
    
    await scraper.stop();
    
  } catch (error) {
    console.error('单个专业测试失败:', error);
  }
}

// 主函数
async function main() {
  const args = process.argv.slice(2);
  
  if (args.includes('--single')) {
    await testSingleMajor();
  } else {
    await testEnhancedScraper();
  }
}

// 运行测试
if (require.main === module) {
  main().catch(console.error);
}

export { testEnhancedScraper, testSingleMajor };