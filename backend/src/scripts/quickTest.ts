import { CompassEduScraper } from '../utils/compassScraper';
import mongoose from 'mongoose';
import { Major } from '../models/Major';
import dotenv from 'dotenv';

// 加载环境变量
dotenv.config();

async function quickTest() {
  console.log('🚀 CompassEdu爬虫快速测试');
  console.log('='.repeat(40));
  
  try {
    // 连接数据库
    console.log('📊 连接数据库...');
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/studyabroad';
    await mongoose.connect(mongoURI);
    console.log('✅ 数据库连接成功\n');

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

    // 保存数据到数据库
    if (result.success && result.data && result.data.length > 0) {
      console.log('\n💾 保存数据到数据库...');
      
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
          
          if (savedCount % 5 === 0) {
            console.log(`已保存 ${savedCount}/${result.data.length} 个专业...`);
          }
        } catch (saveError) {
          console.error(`保存专业失败 (${majorData.title}):`, saveError);
          errorCount++;
        }
      }

      console.log(`\n🎯 数据保存完成: 成功 ${savedCount} 个，失败 ${errorCount} 个`);

      // 显示前3个专业的详细信息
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

      // 显示数据库统计信息
      const totalCount = await Major.countDocuments();
      const universityCount = await Major.distinct('university').then(unis => unis.length);
      
      console.log(`\n📊 数据库统计信息:`);
      console.log(`总专业数: ${totalCount}`);
      console.log(`大学数量: ${universityCount}`);

      // 显示一些有趣的统计
      const top50Count = await Major.countDocuments({ 'ranking.qs': { $lte: 50 } });
      const stemCount = await Major.countDocuments({ 'projectInfo.category': /STEM/i });
      
      console.log(`Top 50大学专业: ${top50Count}`);
      console.log(`STEM专业: ${stemCount}`);

    } else {
      console.log('❌ 没有数据需要保存');
    }

  } catch (error) {
    console.error('🚨 测试过程中出现错误:', error);
  } finally {
    // 关闭数据库连接
    await mongoose.disconnect();
    console.log('\n🔌 数据库连接已关闭');
    console.log('✨ 测试完成！');
    process.exit(0);
  }
}

// 运行测试
quickTest().catch(console.error);