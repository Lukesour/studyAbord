import { CompassEduScraper } from '../utils/compassScraper';
import mongoose from 'mongoose';
import { Major } from '../models/Major';
import dotenv from 'dotenv';

// 加载环境变量
dotenv.config();

async function testScraper() {
  console.log('开始测试CompassEdu爬虫...');
  
  try {
    // 连接数据库
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/studyabroad';
    await mongoose.connect(mongoURI);
    console.log('数据库连接成功');

    // 创建爬虫实例
    const scraper = new CompassEduScraper({
      headless: false, // 设为false以便观察爬取过程
      maxRetries: 2,
      delayBetweenRequests: 3000, // 增加延迟避免被反爬虫
      scrollDelay: 2000
    });

    console.log('开始爬取...');
    const result = await scraper.scrapeAllMajors();

    console.log('\n=== 爬取结果 ===');
    console.log(`成功: ${result.success}`);
    console.log(`总共爬取: ${result.totalScraped} 个专业`);
    console.log(`失败数量: ${result.failedUrls.length}`);
    console.log(`耗时: ${Math.round(result.duration / 1000)} 秒`);

    if (result.error) {
      console.log(`错误: ${result.error}`);
    }

    if (result.failedUrls.length > 0) {
      console.log('\n失败的URL:');
      result.failedUrls.forEach(url => console.log(`- ${url}`));
    }

    // 保存数据到数据库
    if (result.success && result.data && result.data.length > 0) {
      console.log('\n开始保存数据到数据库...');
      
      let savedCount = 0;
      let errorCount = 0;

      for (const majorData of result.data) {
        try {
          await Major.findOneAndUpdate(
            { id: majorData.id },
            majorData,
            { upsert: true, new: true }
          );
          savedCount++;
          
          if (savedCount % 10 === 0) {
            console.log(`已保存 ${savedCount}/${result.data.length} 个专业...`);
          }
        } catch (saveError) {
          console.error(`保存专业失败 (${majorData.title}):`, saveError);
          errorCount++;
        }
      }

      console.log(`\n数据保存完成: 成功 ${savedCount} 个，失败 ${errorCount} 个`);

      // 显示一些示例数据
      console.log('\n=== 示例数据 ===');
      const sampleMajors = await Major.find().limit(3).lean();
      sampleMajors.forEach((major, index) => {
        console.log(`\n${index + 1}. ${major.title}`);
        console.log(`   大学: ${major.university}`);
        console.log(`   学费: ${major.projectInfo?.tuition || '未知'}`);
        console.log(`   时长: ${major.projectInfo?.duration || '未知'}`);
        console.log(`   QS排名: ${major.ranking?.qs || '未知'}`);
      });

      // 显示统计信息
      const totalCount = await Major.countDocuments();
      const universityCount = await Major.distinct('university').then(unis => unis.length);
      
      console.log(`\n=== 数据库统计 ===`);
      console.log(`总专业数: ${totalCount}`);
      console.log(`大学数量: ${universityCount}`);
    }

  } catch (error) {
    console.error('测试过程中出现错误:', error);
  } finally {
    // 关闭数据库连接
    await mongoose.disconnect();
    console.log('\n数据库连接已关闭');
    process.exit(0);
  }
}

// 运行测试
testScraper();