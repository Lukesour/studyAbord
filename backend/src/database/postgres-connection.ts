import { Pool, PoolClient } from 'pg';
import { logger } from '../utils/logger';

// PostgreSQL连接池
let pool: Pool | null = null;

/**
 * 初始化PostgreSQL连接池
 */
export const initPostgresPool = (): Pool => {
  if (pool) {
    return pool;
  }

  const config = {
    host: process.env.POSTGRES_HOST || 'localhost',
    port: parseInt(process.env.POSTGRES_PORT || '5432'),
    database: process.env.POSTGRES_DB || 'studyabroad_cases',
    user: process.env.POSTGRES_USER || process.env.USER || 'postgres',
    password: process.env.POSTGRES_PASSWORD || '', // 默认无密码
    max: 20, // 最大连接数
    idleTimeoutMillis: 30000, // 空闲连接超时时间
    connectionTimeoutMillis: 2000, // 连接超时时间
  };

  pool = new Pool(config);

  // 监听连接池事件
  pool.on('connect', (client) => {
    logger.info('PostgreSQL client connected', { pid: (client as any).processID }, 'POSTGRES');
  });

  pool.on('error', (err) => {
    logger.error('PostgreSQL pool error', { error: err.message }, 'POSTGRES');
  });

  logger.info('PostgreSQL connection pool initialized', config, 'POSTGRES');
  return pool;
};

/**
 * 获取数据库连接
 */
export const getPostgresClient = async (): Promise<PoolClient> => {
  if (!pool) {
    pool = initPostgresPool();
  }
  
  try {
    const client = await pool.connect();
    return client;
  } catch (error) {
    logger.error('Failed to get PostgreSQL client', { error }, 'POSTGRES');
    throw error;
  }
};

/**
 * 执行查询
 */
export const query = async (text: string, params?: any[]): Promise<any> => {
  const client = await getPostgresClient();
  
  try {
    const start = Date.now();
    const result = await client.query(text, params);
    const duration = Date.now() - start;
    
    logger.info('PostgreSQL query executed', { 
      query: text.substring(0, 100) + (text.length > 100 ? '...' : ''),
      duration,
      rows: result.rowCount 
    }, 'POSTGRES');
    
    return result;
  } catch (error) {
    logger.error('PostgreSQL query failed', { 
      query: text.substring(0, 100) + (text.length > 100 ? '...' : ''),
      error 
    }, 'POSTGRES');
    throw error;
  } finally {
    client.release();
  }
};

/**
 * 执行事务
 */
export const transaction = async (callback: (client: PoolClient) => Promise<any>): Promise<any> => {
  const client = await getPostgresClient();
  
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    logger.error('PostgreSQL transaction failed', { error }, 'POSTGRES');
    throw error;
  } finally {
    client.release();
  }
};

/**
 * 关闭连接池
 */
export const closePostgresPool = async (): Promise<void> => {
  if (pool) {
    await pool.end();
    pool = null;
    logger.info('PostgreSQL connection pool closed', undefined, 'POSTGRES');
  }
};

/**
 * 检查数据库连接状态
 */
export const checkPostgresConnection = async (): Promise<boolean> => {
  try {
    const result = await query('SELECT 1 as connected');
    return result.rows.length > 0;
  } catch (error) {
    logger.error('PostgreSQL connection check failed', { error }, 'POSTGRES');
    return false;
  }
};

/**
 * 初始化数据库表
 */
export const initializeTables = async (): Promise<void> => {
  try {
    logger.info('Initializing PostgreSQL tables...', undefined, 'POSTGRES');
    
    // 这里可以读取并执行SQL文件
    // 为了简化，我们先手动执行关键表的创建
    
    // 创建universities表
    await query(`
      CREATE TABLE IF NOT EXISTS universities (
        id SERIAL PRIMARY KEY,
        name VARCHAR(300) NOT NULL,
        name_en VARCHAR(300),
        logo_url VARCHAR(500),
        country VARCHAR(100),
        region VARCHAR(100),
        qs_ranking INTEGER,
        times_ranking INTEGER,
        us_news_ranking INTEGER,
        website VARCHAR(500),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(name, country)
      )
    `);

    // 创建majors表
    await query(`
      CREATE TABLE IF NOT EXISTS majors (
        id SERIAL PRIMARY KEY,
        university_id INTEGER NOT NULL REFERENCES universities(id) ON DELETE CASCADE,
        name VARCHAR(500) NOT NULL,
        name_en VARCHAR(500),
        degree_type VARCHAR(50),
        category VARCHAR(100),
        subcategory VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(university_id, name, degree_type)
      )
    `);

    // 创建admission_cases表
    await query(`
      CREATE TABLE IF NOT EXISTS admission_cases (
        id SERIAL PRIMARY KEY,
        university_id INTEGER NOT NULL REFERENCES universities(id) ON DELETE CASCADE,
        major_id INTEGER NOT NULL REFERENCES majors(id) ON DELETE CASCADE,
        title VARCHAR(1000) NOT NULL,
        case_url VARCHAR(1000) NOT NULL UNIQUE,
        
        -- 录取详情字段
        student_name VARCHAR(100),
        admission_university VARCHAR(300),
        admission_major VARCHAR(500),
        graduation_university VARCHAR(300),
        undergraduate_major VARCHAR(300),
        basic_background TEXT,
        
        -- 主要经历字段
        main_experiences JSONB,
        
        -- 原有字段保持兼容
        student_university VARCHAR(300),
        student_major VARCHAR(300),
        student_degree VARCHAR(50),
        gpa DECIMAL(4,2),
        ielts_score DECIMAL(3,1),
        toefl_score INTEGER,
        gre_score INTEGER,
        gmat_score INTEGER,
        other_scores JSONB,
        work_experience TEXT,
        internship_experience TEXT,
        research_experience TEXT,
        extracurricular_activities TEXT,
        awards_honors TEXT,
        admission_result VARCHAR(50) NOT NULL,
        admission_year VARCHAR(20),
        application_round VARCHAR(50),
        personal_statement_highlights TEXT,
        recommendation_letters TEXT,
        application_timeline TEXT,
        interview_experience TEXT,
        scholarship_info TEXT,
        visa_process TEXT,
        preparation_advice TEXT,
        scraped_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        data_quality_score DECIMAL(3,2) DEFAULT 0.5
      )
    `);

    // 创建case_tags表
    await query(`
      CREATE TABLE IF NOT EXISTS case_tags (
        id SERIAL PRIMARY KEY,
        case_id INTEGER NOT NULL REFERENCES admission_cases(id) ON DELETE CASCADE,
        tag_name VARCHAR(100) NOT NULL,
        tag_category VARCHAR(50),
        UNIQUE(case_id, tag_name)
      )
    `);

    // 创建scraping_tasks表
    await query(`
      CREATE TABLE IF NOT EXISTS scraping_tasks (
        id SERIAL PRIMARY KEY,
        task_type VARCHAR(50) NOT NULL,
        status VARCHAR(50) NOT NULL,
        start_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        end_time TIMESTAMP,
        total_cases INTEGER DEFAULT 0,
        scraped_cases INTEGER DEFAULT 0,
        failed_cases INTEGER DEFAULT 0,
        error_message TEXT,
        config JSONB
      )
    `);

    // 创建索引
    await query(`CREATE INDEX IF NOT EXISTS idx_cases_university_major ON admission_cases(university_id, major_id)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_cases_admission_result ON admission_cases(admission_result)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_cases_admission_year ON admission_cases(admission_year)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_cases_gpa ON admission_cases(gpa)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_cases_student_university ON admission_cases(student_university)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_cases_scraped_at ON admission_cases(scraped_at)`);

    logger.info('PostgreSQL tables initialized successfully', undefined, 'POSTGRES');
  } catch (error) {
    logger.error('Failed to initialize PostgreSQL tables', { error }, 'POSTGRES');
    throw error;
  }
};