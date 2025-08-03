#!/usr/bin/env ts-node

import { initPostgresPool, initializeTables, query } from '../database/postgres-connection';
import { logger } from '../utils/logger';

/**
 * 验证数据库设置是否正确
 */

async function verifyDatabaseSetup() {
  try {
    logger.info('开始验证数据库设置...', undefined, 'DB_VERIFY');
    
    // 初始化连接池和表
    initPostgresPool();
    await initializeTables();
    
    // 检查表是否存在
    const tablesResult = await query(`
      SELECT table_name, column_name, data_type 
      FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name IN ('universities', 'majors', 'admission_cases')
      ORDER BY table_name, ordinal_position
    `);
    
    const tableStructure: { [key: string]: any[] } = {};
    tablesResult.rows.forEach((row: any) => {
      if (!tableStructure[row.table_name]) {
        tableStructure[row.table_name] = [];
      }
      tableStructure[row.table_name].push({
        column: row.column_name,
        type: row.data_type
      });
    });
    
    logger.info('数据库表结构', { structure: tableStructure }, 'DB_VERIFY');
    
    // 检查外键约束
    const constraintsResult = await query(`
      SELECT 
        tc.table_name, 
        tc.constraint_name, 
        tc.constraint_type,
        kcu.column_name,
        ccu.table_name AS foreign_table_name,
        ccu.column_name AS foreign_column_name 
      FROM information_schema.table_constraints AS tc 
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
      JOIN information_schema.constraint_column_usage AS ccu
        ON ccu.constraint_name = tc.constraint_name
        AND ccu.table_schema = tc.table_schema
      WHERE tc.constraint_type = 'FOREIGN KEY' 
      AND tc.table_name IN ('majors', 'admission_cases')
    `);
    
    logger.info('外键约束', { constraints: constraintsResult.rows }, 'DB_VERIFY');
    
    // 测试插入示例数据
    logger.info('测试插入示例数据...', undefined, 'DB_VERIFY');
    
    // 插入测试大学
    const universityResult = await query(`
      INSERT INTO universities (name, name_en, country) 
      VALUES ('测试大学', 'Test University', '中国') 
      ON CONFLICT (name, country) DO UPDATE SET name = EXCLUDED.name
      RETURNING id
    `);
    const universityId = universityResult.rows[0].id;
    
    // 插入测试专业
    const majorResult = await query(`
      INSERT INTO majors (university_id, name, name_en, degree_type) 
      VALUES ($1, '测试专业', 'Test Major', '硕士') 
      ON CONFLICT (university_id, name, degree_type) DO UPDATE SET name = EXCLUDED.name
      RETURNING id
    `, [universityId]);
    const majorId = majorResult.rows[0].id;
    
    // 插入测试案例
    await query(`
      INSERT INTO admission_cases (
        university_id, major_id, title, case_url,
        student_name, admission_university, admission_major,
        graduation_university, undergraduate_major, basic_background,
        main_experiences, admission_result, admission_year
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      ON CONFLICT (case_url) DO UPDATE SET title = EXCLUDED.title
    `, [
      universityId,
      majorId,
      '测试案例标题',
      'https://test.example.com/case/123',
      '张同学',
      '测试大学',
      '测试专业',
      '本科大学',
      '本科专业',
      '985院校，GPA 3.8',
      JSON.stringify(['实习经历：腾讯实习生', '竞赛获奖：ACM银牌', '研究项目：机器学习项目']),
      'offer',
      '2024年08月'
    ]);
    
    // 验证层级结构查询
    const hierarchyResult = await query(`
      SELECT 
        u.name as university,
        m.name as major,
        ac.title,
        ac.student_name,
        ac.main_experiences
      FROM universities u
      JOIN majors m ON u.id = m.university_id
      JOIN admission_cases ac ON m.id = ac.major_id
      WHERE u.name = '测试大学'
    `);
    
    logger.info('层级结构查询测试', { result: hierarchyResult.rows }, 'DB_VERIFY');
    
    // 清理测试数据
    await query('DELETE FROM admission_cases WHERE case_url = $1', ['https://test.example.com/case/123']);
    await query('DELETE FROM majors WHERE name = $1', ['测试专业']);
    await query('DELETE FROM universities WHERE name = $1', ['测试大学']);
    
    logger.info('✅ 数据库设置验证成功！', undefined, 'DB_VERIFY');
    return true;
    
  } catch (error) {
    logger.error('❌ 数据库设置验证失败', { error }, 'DB_VERIFY');
    return false;
  }
}

async function main() {
  const success = await verifyDatabaseSetup();
  process.exit(success ? 0 : 1);
}

if (require.main === module) {
  main();
}