#!/usr/bin/env ts-node

import { query } from '../database/postgres-connection';
import { logger } from '../utils/logger';

/**
 * 展示爬取的数据统计和示例
 */

async function showDataStatistics() {
  try {
    logger.info('📊 CompassEdu爬取数据统计报告', undefined, 'DATA_REPORT');
    
    // 总体统计
    const totalStats = await query(`
      SELECT 
        COUNT(*) as total_cases,
        COUNT(DISTINCT university_id) as universities,
        COUNT(DISTINCT major_id) as majors
      FROM admission_cases
    `);
    
    console.log('\n=== 总体统计 ===');
    console.log(`📚 总案例数: ${totalStats.rows[0].total_cases}`);
    console.log(`🏫 大学数量: ${totalStats.rows[0].universities}`);
    console.log(`🎓 专业数量: ${totalStats.rows[0].majors}`);
    
    // 大学排行
    const universityStats = await query(`
      SELECT 
        u.name as university,
        COUNT(DISTINCT m.id) as major_count,
        COUNT(ac.id) as case_count
      FROM universities u
      LEFT JOIN majors m ON u.id = m.university_id
      LEFT JOIN admission_cases ac ON m.id = ac.major_id
      GROUP BY u.id, u.name
      HAVING COUNT(ac.id) > 0
      ORDER BY case_count DESC
      LIMIT 10
    `);
    
    console.log('\n=== 大学案例排行 ===');
    universityStats.rows.forEach((row: any, index: number) => {
      console.log(`${index + 1}. ${row.university}: ${row.case_count}个案例, ${row.major_count}个专业`);
    });
    
    // 最新案例
    const recentCases = await query(`
      SELECT 
        u.name as university,
        m.name as major,
        ac.title,
        ac.student_name,
        ac.basic_background,
        ac.scraped_at
      FROM admission_cases ac
      JOIN universities u ON ac.university_id = u.id
      JOIN majors m ON ac.major_id = m.id
      ORDER BY ac.scraped_at DESC
      LIMIT 5
    `);
    
    console.log('\n=== 最新爬取案例 ===');
    recentCases.rows.forEach((row: any, index: number) => {
      console.log(`${index + 1}. ${row.student_name} - ${row.university}`);
      console.log(`   专业: ${row.major}`);
      console.log(`   背景: ${row.basic_background}`);
      console.log(`   时间: ${new Date(row.scraped_at).toLocaleString()}`);
      console.log('');
    });
    
    // 主要经历示例
    const experienceCases = await query(`
      SELECT 
        student_name,
        main_experiences
      FROM admission_cases
      WHERE main_experiences IS NOT NULL 
        AND jsonb_array_length(main_experiences) > 0
      LIMIT 3
    `);
    
    console.log('\n=== 主要经历示例 ===');
    experienceCases.rows.forEach((row: any, index: number) => {
      console.log(`${index + 1}. ${row.student_name}的主要经历:`);
      try {
        const experiences = JSON.parse(row.main_experiences);
        if (Array.isArray(experiences)) {
          experiences.slice(0, 5).forEach((exp: string, expIndex: number) => {
            console.log(`   ${expIndex + 1}. ${exp}`);
          });
        }
      } catch (error) {
        console.log(`   解析经历数据时出错: ${error}`);
      }
      console.log('');
    });
    
    // 数据质量检查
    const qualityCheck = await query(`
      SELECT 
        COUNT(*) as total,
        COUNT(student_name) as has_name,
        COUNT(basic_background) as has_background,
        COUNT(main_experiences) as has_experiences
      FROM admission_cases
    `);
    
    console.log('\n=== 数据质量检查 ===');
    const quality = qualityCheck.rows[0];
    console.log(`✅ 学生姓名完整率: ${(quality.has_name / quality.total * 100).toFixed(1)}%`);
    console.log(`✅ 基本背景完整率: ${(quality.has_background / quality.total * 100).toFixed(1)}%`);
    console.log(`✅ 主要经历完整率: ${(quality.has_experiences / quality.total * 100).toFixed(1)}%`);
    
    console.log('\n🎉 数据展示完成！');
    
  } catch (error) {
    logger.error('数据展示失败', { error }, 'DATA_REPORT');
  }
}

async function main() {
  await showDataStatistics();
  process.exit(0);
}

if (require.main === module) {
  main();
}