-- CompassEdu专业信息数据库表结构
-- 基于对CompassEdu网站的分析设计

-- 主表：专业基本信息
CREATE TABLE IF NOT EXISTS majors (
    id VARCHAR(255) PRIMARY KEY,
    name VARCHAR(500) NOT NULL COMMENT '专业中文名称',
    name_en VARCHAR(500) NOT NULL COMMENT '专业英文名称',
    university_id VARCHAR(255) NOT NULL COMMENT '大学ID',
    university_name VARCHAR(300) NOT NULL COMMENT '大学中文名称',
    university_name_en VARCHAR(300) NOT NULL COMMENT '大学英文名称',
    location VARCHAR(200) COMMENT '具体位置',
    country VARCHAR(100) COMMENT '国家',
    region VARCHAR(100) COMMENT '地区',
    
    -- 排名信息
    qs_ranking INT COMMENT 'QS世界大学排名',
    times_ranking INT COMMENT 'Times排名',
    us_news_ranking INT COMMENT 'US News排名',
    
    -- 项目基本信息
    degree ENUM('bachelor', 'master', 'phd', 'diploma', 'certificate') NOT NULL COMMENT '学位类型',
    project_intro TEXT COMMENT '项目简介',
    major_direction VARCHAR(500) COMMENT '专业方向',
    project_category VARCHAR(100) COMMENT '项目类别（STEM/非STEM）',
    
    -- 时间和费用信息
    admission_time VARCHAR(100) COMMENT '入学时间',
    duration VARCHAR(100) COMMENT '项目时长',
    tuition VARCHAR(200) COMMENT '学费',
    
    -- 项目规模和统计信息
    project_size INT COMMENT '项目规模（招生人数）',
    average_gpa DECIMAL(3,2) COMMENT '平均绩点要求',
    international_student_ratio DECIMAL(5,2) COMMENT '国际学生比例',
    gender_ratio VARCHAR(100) COMMENT '男女比例',
    employment_rate DECIMAL(5,2) COMMENT '就业率',
    average_salary VARCHAR(200) COMMENT '平均起薪',
    
    -- 数据来源信息
    source_url VARCHAR(1000) NOT NULL COMMENT '原始页面URL',
    last_updated DATETIME NOT NULL COMMENT '最后更新时间',
    scraped_at DATETIME NOT NULL COMMENT '抓取时间',
    data_version VARCHAR(50) DEFAULT '1.0' COMMENT '数据版本',
    reliability ENUM('high', 'medium', 'low') DEFAULT 'medium' COMMENT '数据可靠性',
    
    -- 系统字段
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    -- 索引
    INDEX idx_university_name (university_name),
    INDEX idx_country (country),
    INDEX idx_region (region),
    INDEX idx_degree (degree),
    INDEX idx_qs_ranking (qs_ranking),
    INDEX idx_last_updated (last_updated),
    FULLTEXT idx_name_search (name, name_en, major_direction)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='专业基本信息表';

-- 申请要求表
CREATE TABLE IF NOT EXISTS application_requirements (
    id VARCHAR(255) PRIMARY KEY,
    major_id VARCHAR(255) NOT NULL,
    
    -- 学术要求（JSON格式存储数组）
    academic_requirements JSON COMMENT '学术要求列表',
    
    -- 语言要求（JSON格式存储对象）
    language_requirements JSON COMMENT '语言要求详情',
    
    -- 工作经验要求（JSON格式存储对象）
    work_experience JSON COMMENT '工作经验要求',
    
    -- 其他要求（JSON格式存储数组）
    other_requirements JSON COMMENT '其他要求列表',
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (major_id) REFERENCES majors(id) ON DELETE CASCADE,
    INDEX idx_major_id (major_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='申请要求表';

-- 申请时间线表
CREATE TABLE IF NOT EXISTS application_timeline (
    id VARCHAR(255) PRIMARY KEY,
    major_id VARCHAR(255) NOT NULL,
    year VARCHAR(20) NOT NULL COMMENT '申请年份（如：2025Fall）',
    round VARCHAR(100) NOT NULL COMMENT '申请轮次',
    open_date DATE COMMENT '开放申请日期',
    deadline DATE NOT NULL COMMENT '截止日期',
    decision_date DATE COMMENT '出结果日期',
    note TEXT COMMENT '备注信息',
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (major_id) REFERENCES majors(id) ON DELETE CASCADE,
    INDEX idx_major_id (major_id),
    INDEX idx_year (year),
    INDEX idx_deadline (deadline)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='申请时间线表';

-- 课程设置表
CREATE TABLE IF NOT EXISTS coursework (
    id VARCHAR(255) PRIMARY KEY,
    major_id VARCHAR(255) NOT NULL,
    course_type ENUM('core', 'elective', 'practical') NOT NULL COMMENT '课程类型',
    course_name VARCHAR(300) NOT NULL COMMENT '课程名称',
    course_description TEXT COMMENT '课程描述',
    credits INT COMMENT '学分',
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (major_id) REFERENCES majors(id) ON DELETE CASCADE,
    INDEX idx_major_id (major_id),
    INDEX idx_course_type (course_type),
    FULLTEXT idx_course_search (course_name, course_description)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='课程设置表';

-- 专业方向表
CREATE TABLE IF NOT EXISTS specializations (
    id VARCHAR(255) PRIMARY KEY,
    major_id VARCHAR(255) NOT NULL,
    name VARCHAR(300) NOT NULL COMMENT '方向中文名称',
    name_en VARCHAR(300) COMMENT '方向英文名称',
    description TEXT COMMENT '方向描述',
    required_courses JSON COMMENT '该方向的必修课程',
    career_prospects JSON COMMENT '职业前景',
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (major_id) REFERENCES majors(id) ON DELETE CASCADE,
    INDEX idx_major_id (major_id),
    FULLTEXT idx_specialization_search (name, name_en, description)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='专业方向表';

-- 职业信息表
CREATE TABLE IF NOT EXISTS career_info (
    id VARCHAR(255) PRIMARY KEY,
    major_id VARCHAR(255) NOT NULL,
    career_prospects JSON COMMENT '职业前景列表',
    top_employers JSON COMMENT '主要雇主列表',
    average_starting_salary VARCHAR(200) COMMENT '平均起薪',
    salary_range VARCHAR(200) COMMENT '薪资范围',
    job_market_outlook TEXT COMMENT '就业市场前景',
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (major_id) REFERENCES majors(id) ON DELETE CASCADE,
    INDEX idx_major_id (major_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='职业信息表';

-- 申请材料表
CREATE TABLE IF NOT EXISTS application_materials (
    id VARCHAR(255) PRIMARY KEY,
    major_id VARCHAR(255) NOT NULL,
    transcripts BOOLEAN DEFAULT FALSE COMMENT '是否需要成绩单',
    personal_statement BOOLEAN DEFAULT FALSE COMMENT '是否需要个人陈述',
    recommendation_letters JSON COMMENT '推荐信要求',
    resume BOOLEAN DEFAULT FALSE COMMENT '是否需要简历',
    portfolio BOOLEAN COMMENT '是否需要作品集',
    writing_sample BOOLEAN COMMENT '是否需要写作样本',
    interviews JSON COMMENT '面试要求',
    additional_materials JSON COMMENT '其他材料要求',
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (major_id) REFERENCES majors(id) ON DELETE CASCADE,
    INDEX idx_major_id (major_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='申请材料表';

-- 奖学金信息表
CREATE TABLE IF NOT EXISTS scholarship_info (
    id VARCHAR(255) PRIMARY KEY,
    major_id VARCHAR(255) NOT NULL,
    available BOOLEAN DEFAULT FALSE COMMENT '是否有奖学金',
    types JSON COMMENT '奖学金类型',
    eligibility JSON COMMENT '申请条件',
    amount VARCHAR(200) COMMENT '奖学金金额',
    application_process TEXT COMMENT '申请流程',
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (major_id) REFERENCES majors(id) ON DELETE CASCADE,
    INDEX idx_major_id (major_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='奖学金信息表';

-- 就业支持表
CREATE TABLE IF NOT EXISTS career_support (
    id VARCHAR(255) PRIMARY KEY,
    major_id VARCHAR(255) NOT NULL,
    internship_program BOOLEAN DEFAULT FALSE COMMENT '是否有实习项目',
    career_services BOOLEAN DEFAULT FALSE COMMENT '是否有就业服务',
    alumni_network BOOLEAN DEFAULT FALSE COMMENT '是否有校友网络',
    job_placement_rate DECIMAL(5,2) COMMENT '就业安置率',
    partner_companies JSON COMMENT '合作企业',
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (major_id) REFERENCES majors(id) ON DELETE CASCADE,
    INDEX idx_major_id (major_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='就业支持表';

-- 住宿信息表
CREATE TABLE IF NOT EXISTS accommodation_info (
    id VARCHAR(255) PRIMARY KEY,
    major_id VARCHAR(255) NOT NULL,
    on_campus_housing BOOLEAN DEFAULT FALSE COMMENT '是否有校内住宿',
    housing_guaranteed BOOLEAN DEFAULT FALSE COMMENT '是否保证住宿',
    average_rent VARCHAR(200) COMMENT '平均租金',
    housing_options JSON COMMENT '住宿选项',
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (major_id) REFERENCES majors(id) ON DELETE CASCADE,
    INDEX idx_major_id (major_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='住宿信息表';

-- 生活费用表
CREATE TABLE IF NOT EXISTS living_costs (
    id VARCHAR(255) PRIMARY KEY,
    major_id VARCHAR(255) NOT NULL,
    estimated_annual_cost VARCHAR(200) COMMENT '预估年度费用',
    cost_breakdown JSON COMMENT '费用明细',
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (major_id) REFERENCES majors(id) ON DELETE CASCADE,
    INDEX idx_major_id (major_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='生活费用表';

-- 国际学生信息表
CREATE TABLE IF NOT EXISTS international_student_info (
    id VARCHAR(255) PRIMARY KEY,
    major_id VARCHAR(255) NOT NULL,
    visa_support BOOLEAN DEFAULT FALSE COMMENT '是否提供签证支持',
    orientation_program BOOLEAN DEFAULT FALSE COMMENT '是否有迎新项目',
    english_support BOOLEAN DEFAULT FALSE COMMENT '是否有英语支持',
    cultural_support BOOLEAN DEFAULT FALSE COMMENT '是否有文化支持',
    work_permission JSON COMMENT '工作许可信息',
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (major_id) REFERENCES majors(id) ON DELETE CASCADE,
    INDEX idx_major_id (major_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='国际学生信息表';

-- 认证信息表
CREATE TABLE IF NOT EXISTS accreditation (
    id VARCHAR(255) PRIMARY KEY,
    major_id VARCHAR(255) NOT NULL,
    program_accreditation JSON COMMENT '项目认证',
    professional_recognition JSON COMMENT '专业认可',
    international_recognition JSON COMMENT '国际认可',
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (major_id) REFERENCES majors(id) ON DELETE CASCADE,
    INDEX idx_major_id (major_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='认证信息表';

-- 数据元信息表
CREATE TABLE IF NOT EXISTS major_metadata (
    id VARCHAR(255) PRIMARY KEY,
    major_id VARCHAR(255) NOT NULL,
    screenshots JSON COMMENT '页面截图路径',
    notes JSON COMMENT '备注信息',
    data_quality_score DECIMAL(3,2) COMMENT '数据质量评分',
    validation_status ENUM('pending', 'validated', 'rejected') DEFAULT 'pending' COMMENT '验证状态',
    validation_notes TEXT COMMENT '验证备注',
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (major_id) REFERENCES majors(id) ON DELETE CASCADE,
    INDEX idx_major_id (major_id),
    INDEX idx_validation_status (validation_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='数据元信息表';

-- 创建视图：专业搜索视图
CREATE OR REPLACE VIEW major_search_view AS
SELECT 
    m.id,
    m.name,
    m.name_en,
    m.university_name,
    m.university_name_en,
    m.location,
    m.country,
    m.region,
    m.qs_ranking,
    m.degree,
    m.duration,
    m.tuition,
    m.project_category,
    m.major_direction,
    m.employment_rate,
    m.average_salary,
    m.last_updated,
    -- 获取最近的申请截止日期
    (SELECT MIN(deadline) 
     FROM application_timeline at 
     WHERE at.major_id = m.id 
     AND deadline >= CURDATE()) as next_deadline,
    -- 语言要求摘要
    (SELECT JSON_EXTRACT(language_requirements, '$.ielts.total')
     FROM application_requirements ar 
     WHERE ar.major_id = m.id 
     LIMIT 1) as ielts_requirement,
    (SELECT JSON_EXTRACT(language_requirements, '$.toefl.total')
     FROM application_requirements ar 
     WHERE ar.major_id = m.id 
     LIMIT 1) as toefl_requirement
FROM majors m
WHERE m.reliability IN ('high', 'medium');

-- 创建存储过程：搜索专业
DELIMITER //
CREATE PROCEDURE SearchMajors(
    IN p_keywords VARCHAR(500),
    IN p_countries JSON,
    IN p_degrees JSON,
    IN p_qs_ranking_min INT,
    IN p_qs_ranking_max INT,
    IN p_page INT,
    IN p_page_size INT
)
BEGIN
    DECLARE v_offset INT DEFAULT 0;
    
    SET v_offset = (p_page - 1) * p_page_size;
    
    SELECT 
        id, name, name_en, university_name, university_name_en,
        location, country, qs_ranking, degree, duration, tuition,
        next_deadline, ielts_requirement, toefl_requirement
    FROM major_search_view
    WHERE 
        (p_keywords IS NULL OR 
         MATCH(name, name_en, major_direction) AGAINST(p_keywords IN NATURAL LANGUAGE MODE))
    AND (p_countries IS NULL OR JSON_CONTAINS(p_countries, JSON_QUOTE(country)))
    AND (p_degrees IS NULL OR JSON_CONTAINS(p_degrees, JSON_QUOTE(degree)))
    AND (p_qs_ranking_min IS NULL OR qs_ranking >= p_qs_ranking_min)
    AND (p_qs_ranking_max IS NULL OR qs_ranking <= p_qs_ranking_max)
    ORDER BY 
        CASE WHEN p_keywords IS NOT NULL THEN
            MATCH(name, name_en, major_direction) AGAINST(p_keywords IN NATURAL LANGUAGE MODE)
        ELSE 0 END DESC,
        qs_ranking ASC
    LIMIT p_page_size OFFSET v_offset;
END //
DELIMITER ;

-- 插入示例数据（基于CompassEdu网站的实际数据结构）
INSERT INTO majors (
    id, name, name_en, university_id, university_name, university_name_en,
    location, country, region, qs_ranking, degree, project_intro, major_direction,
    project_category, admission_time, duration, tuition, source_url,
    last_updated, scraped_at, data_version
) VALUES 
(
    'compassedu_mit_finance_001',
    '麻省理工学院金融硕士',
    'Master of Finance',
    'mit',
    '麻省理工学院',
    'Massachusetts Institute of Technology',
    '马萨诸塞州',
    '美国',
    'North America',
    1,
    'master',
    '麻省理工学院金融硕士项目是世界顶级的金融教育项目，专注于培养金融领域的领导者。',
    '金融工程、投资管理、风险管理',
    'STEM',
    '秋季',
    '12个月',
    '$80,000',
    'https://m.compassedu.hk/major/sample/mit-finance',
    NOW(),
    NOW(),
    '1.0'
);

-- 为示例数据插入申请要求
INSERT INTO application_requirements (
    id, major_id, academic_requirements, language_requirements
) VALUES (
    'req_mit_finance_001',
    'compassedu_mit_finance_001',
    JSON_ARRAY('学士学位', 'GPA 3.5以上', 'GMAT 700+或GRE同等成绩'),
    JSON_OBJECT(
        'ielts', JSON_OBJECT('total', 7.0, 'listening', 6.5, 'reading', 6.5, 'writing', 6.5, 'speaking', 6.5, 'required', true),
        'toefl', JSON_OBJECT('total', 100, 'required', true, 'note', '各部分不低于25分'),
        'gmat', JSON_OBJECT('required', true, 'minimumScore', 700),
        'gre', JSON_OBJECT('required', false, 'note', '可替代GMAT')
    )
);

-- 为示例数据插入申请时间线
INSERT INTO application_timeline (
    id, major_id, year, round, deadline
) VALUES 
('timeline_mit_finance_001_r1', 'compassedu_mit_finance_001', '2025Fall', 'Round 1', '2024-10-15'),
('timeline_mit_finance_001_r2', 'compassedu_mit_finance_001', '2025Fall', 'Round 2', '2024-12-15'),
('timeline_mit_finance_001_r3', 'compassedu_mit_finance_001', '2025Fall', 'Round 3', '2025-02-15');