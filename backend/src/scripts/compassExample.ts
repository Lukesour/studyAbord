/**
 * CompassEdu爬虫使用示例
 * 
 * 这个脚本展示了如何使用CompassEdu爬虫的各种功能
 */

import { CompassEduScraper } from '../utils/compassScraper';
import { Major } from '../models/Major';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

async function runExample() {
  console.log('🚀 CompassEdu爬虫使用示例');
  console.log('================================\n');

  try {
    // 1. 连接数据库
    console.log('📊 连接数据库...');
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/studyabroad';
    await mongoose.connect(mongoURI);
    console.log('✅ 数据库连接成功\n');

    // 2. 创建爬虫实例
    console.log('🕷️  创建爬虫实例...');
    const scraper = new CompassEduScraper({
      headless: false,        // 可视化模式，便于观察
      maxRetries: 2,          // 最大重试2次
      delayBetweenRequests: 3000,  // 3秒延迟
      scrollDelay: 2000       // 2秒滚动延迟
    });
    console.log('✅ 爬虫实例创建成功\n');

    // 3. 开始爬取（限制数量以便演示）
    console.log('🔍 开始爬取专业信息...');
    console.log('注意：这是演示模式，只会爬取前几个专业\n');
    
    const result = await scraper.scrapeAllMajors();

    // 4. 显示结果
    console.log('\n📈 爬取结果统计:');
    console.log(`✅ 成功爬取: ${result.totalScraped} 个专业`);
    console.log(`❌ 失败数量: ${result.failedUrls.length} 个`);
    console.log(`⏱️  总耗时: ${Math.round(result.duration / 1000)} 秒`);
    
    if (result.error) {
      console.log(`🚨 错误信息: ${result.error}`);
    }

    // 5. 保存数据到数据库
    if (result.success && result.data && result.data.length > 0) {
      console.log('\n💾 保存数据到数据库...');
      
      let savedCount = 0;
      for (const majorData of result.data) {
        try {
          await Major.findOneAndUpdate(
            { id: majorData.id },
            majorData,
            { upsert: true, new: true }
          );
          savedCount++;
        } catch (saveError) {
          console.error(`保存失败: ${majorData.title}`, saveError);
        }
      }
      
      console.log(`✅ 成功保存 ${savedCount} 个专业到数据库\n`);

      // 6. 展示一些示例数据
      console.log('📋 示例专业数据:');
      console.log('================');
      
      const sampleMajors = result.data.slice(0, 3);
      sampleMajors.forEach((major, index) => {
        console.log(`\n${index + 1}. ${major.title}`);
        console.log(`   🏫 大学: ${major.university}`);
        console.log(`   💰 学费: ${major.projectInfo?.tuition || '未知'}`);
        console.log(`   ⏰ 时长: ${major.projectInfo?.duration || '未知'}`);
        console.log(`   📊 QS排名: ${major.ranking?.qs || '未知'}`);
        console.log(`   🌍 位置: ${major.location || '未知'}`);
        console.log(`   📝 类别: ${major.projectInfo?.category || '未知'}`);
      });

      // 7. 数据库查询示例
      console.log('\n🔍 数据库查询示例:');
      console.log('==================');
      
      // 查询总数
      const totalCount = await Major.countDocuments();
      console.log(`📊 数据库中总专业数: ${totalCount}`);
      
      // 查询大学数量
      const universities = await Major.distinct('university');
      console.log(`🏫 涉及大学数量: ${universities.length}`);
      
      // 查询Top 50大学的专业
      const top50Majors = await Major.find({ 'ranking.qs': { $lte: 50 } }).limit(5);
      console.log(`🏆 Top 50大学专业示例 (前5个):`);
      top50Majors.forEach((major, index) => {
        console.log(`   ${index + 1}. ${major.title} - ${major.university} (QS: ${major.ranking?.qs})`);
      });

      // 8. API使用示例
      console.log('\n🌐 API使用示例:');
      console.log('===============');
      console.log('启动服务器后，你可以使用以下API:');
      console.log('');
      console.log('📡 爬虫控制:');
      console.log('  POST /api/scraper/start     - 开始爬取');
      console.log('  GET  /api/scraper/progress  - 查看进度');
      console.log('  POST /api/scraper/stop      - 停止爬取');
      console.log('');
      console.log('📊 数据查询:');
      console.log('  GET  /api/scraper/majors    - 获取专业列表');
      console.log('  GET  /api/scraper/majors/:id - 获取专业详情');
      console.log('  GET  /api/scraper/statistics - 获取统计信息');
      console.log('');
      console.log('🗑️  数据管理:');
      console.log('  DELETE /api/scraper/majors  - 清空所有数据');

    } else {
      console.log('❌ 没有数据需要保存');
    }

  } catch (error) {
    console.error('🚨 示例运行失败:', error);
  } finally {
    // 关闭数据库连接
    await mongoose.disconnect();
    console.log('\n🔌 数据库连接已关闭');
    console.log('✨ 示例运行完成！');
    process.exit(0);
  }
}

// 运行示例
if (require.main === module) {
  runExample().catch(console.error);
}

export { runExample };