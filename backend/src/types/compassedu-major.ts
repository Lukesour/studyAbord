// CompassEdu专业信息的完整数据结构
// 这个结构基于对CompassEdu网站的分析，包含了所有可能的专业信息字段

export interface CompassEduMajorComplete {
  // 基本标识信息
  id: string;
  name: string; // 中文名称
  nameEn: string; // 英文名称
  universityId: string;
  universityName: string; // 大学中文名称
  universityNameEn: string; // 大学英文名称
  
  // 地理位置信息
  location: string; // 具体位置（如：马萨诸塞州）
  country: string; // 国家
  region: string; // 地区（如：North America, Europe, Asia）
  
  // 排名信息
  qsRanking?: number; // QS世界大学排名
  timesRanking?: number; // Times排名
  usNewsRanking?: number; // US News排名
  
  // 项目基本信息
  degree: 'bachelor' | 'master' | 'phd' | 'diploma' | 'certificate';
  projectIntro: string; // 项目简介
  majorDirection: string; // 专业方向
  projectCategory: string; // 项目类别（STEM/非STEM）
  
  // 时间和费用信息
  admissionTime: string; // 入学时间（如：秋季、春季）
  duration: string; // 项目时长（如：12个月、2年）
  tuition: string; // 学费
  
  // 项目规模和统计信息
  projectSize?: number; // 项目规模（招生人数）
  averageGPA?: number; // 平均绩点要求
  internationalStudentRatio?: number; // 国际学生比例
  genderRatio?: string; // 男女比例
  employmentRate?: number; // 就业率
  averageSalary?: string; // 平均起薪
  
  // 申请要求
  applicationRequirements: {
    // 学术要求
    academicRequirements: string[];
    
    // 语言要求
    languageRequirements: {
      // 雅思要求
      ielts?: {
        total: number;
        listening?: number;
        reading?: number;
        writing?: number;
        speaking?: number;
        required: boolean;
        note?: string;
      };
      
      // 托福要求
      toefl?: {
        total: number;
        listening?: number;
        reading?: number;
        writing?: number;
        speaking?: number;
        required: boolean;
        note?: string;
      };
      
      // GMAT要求
      gmat?: {
        required: boolean;
        minimumScore?: number;
        averageScore?: number;
        note?: string;
      };
      
      // GRE要求
      gre?: {
        required: boolean;
        minimumScore?: number;
        averageScore?: number;
        note?: string;
      };
      
      // 其他语言考试
      other?: Array<{
        testName: string;
        required: boolean;
        score?: string;
        note?: string;
      }>;
    };
    
    // 工作经验要求
    workExperience?: {
      required: boolean;
      minimumYears?: number;
      preferredYears?: number;
      industryPreference?: string[];
      note?: string;
    };
    
    // 其他要求
    otherRequirements?: string[];
  };
  
  // 申请时间线
  applicationTimeline: Array<{
    year: string; // 如：2025Fall, 2025Spring
    rounds: Array<{
      round: string; // 如：Round 1, Early Decision
      openDate?: string; // 开放申请日期
      deadline: string; // 截止日期
      decisionDate?: string; // 出结果日期
      note?: string; // 备注
    }>;
  }>;
  
  // 课程设置
  coursework: {
    coreClasses: string[]; // 核心课程
    electiveClasses?: string[]; // 选修课程
    practicalComponents?: string[]; // 实践环节（如：实习、项目）
    totalCredits?: number; // 总学分
    note?: string;
  };
  
  // 细分方向/专业分支
  specializations: Array<{
    name: string; // 方向名称
    nameEn?: string; // 英文名称
    description?: string; // 方向描述
    requiredCourses?: string[]; // 该方向的必修课程
    careerProspects?: string[]; // 职业前景
  }>;
  
  // 职业发展
  careerInfo: {
    careerProspects: string[]; // 职业前景
    topEmployers?: string[]; // 主要雇主
    averageStartingSalary?: string; // 平均起薪
    salaryRange?: string; // 薪资范围
    jobMarketOutlook?: string; // 就业市场前景
  };
  
  // 申请材料要求
  applicationMaterials: {
    transcripts: boolean; // 成绩单
    personalStatement: boolean; // 个人陈述
    recommendationLetters: {
      required: boolean;
      count?: number;
      preferredSources?: string[]; // 推荐人来源偏好
    };
    resume: boolean; // 简历
    portfolio?: boolean; // 作品集（艺术类专业）
    writingSample?: boolean; // 写作样本
    interviews?: {
      required: boolean;
      type?: string; // 面试类型（视频、电话、现场）
    };
    additionalMaterials?: string[]; // 其他材料
  };
  
  // 奖学金信息
  scholarshipInfo?: {
    available: boolean;
    types?: string[]; // 奖学金类型
    eligibility?: string[]; // 申请条件
    amount?: string; // 奖学金金额
    applicationProcess?: string; // 申请流程
  };
  
  // 实习和就业支持
  careerSupport?: {
    internshipProgram?: boolean;
    careerServices?: boolean;
    alumniNetwork?: boolean;
    jobPlacementRate?: number;
    partnerCompanies?: string[];
  };
  
  // 住宿信息
  accommodationInfo?: {
    onCampusHousing?: boolean;
    housingGuaranteed?: boolean;
    averageRent?: string;
    housingOptions?: string[];
  };
  
  // 生活费用
  livingCosts?: {
    estimatedAnnualCost?: string;
    breakdown?: {
      housing?: string;
      food?: string;
      transportation?: string;
      personalExpenses?: string;
      books?: string;
    };
  };
  
  // 国际学生特殊信息
  internationalStudentInfo?: {
    visaSupport?: boolean;
    orientationProgram?: boolean;
    englishSupport?: boolean;
    culturalSupport?: boolean;
    workPermission?: {
      onCampus?: boolean;
      offCampus?: boolean;
      postGraduation?: string; // 如：OPT, STEM OPT
    };
  };
  
  // 认证信息
  accreditation?: {
    programAccreditation?: string[];
    professionalRecognition?: string[];
    internationalRecognition?: string[];
  };
  
  // 数据来源和更新信息
  metadata: {
    dataSource: 'CompassEdu';
    sourceUrl: string; // 原始页面URL
    lastUpdated: string; // 最后更新时间
    scrapedAt: string; // 抓取时间
    dataVersion: string; // 数据版本
    screenshots?: string[]; // 页面截图路径
    reliability?: 'high' | 'medium' | 'low'; // 数据可靠性
    notes?: string[]; // 备注信息
  };
}

// 简化版本，用于列表展示
export interface CompassEduMajorSummary {
  id: string;
  name: string;
  nameEn: string;
  universityName: string;
  universityNameEn: string;
  location: string;
  country: string;
  qsRanking?: number;
  degree: string;
  duration: string;
  tuition: string;
  applicationDeadline: string; // 最近的申请截止日期
  category: string; // 专业分类
  lastUpdated: string;
}

// 用于搜索和筛选的接口
export interface MajorSearchFilters {
  // 基本筛选
  countries?: string[];
  regions?: string[];
  degrees?: string[];
  categories?: string[];
  
  // 排名筛选
  qsRankingRange?: {
    min?: number;
    max?: number;
  };
  
  // 费用筛选
  tuitionRange?: {
    min?: number;
    max?: number;
    currency?: string;
  };
  
  // 时长筛选
  durationRange?: {
    min?: number; // 月数
    max?: number;
  };
  
  // 语言要求筛选
  languageRequirements?: {
    ieltsMin?: number;
    toeflMin?: number;
    gmatRequired?: boolean;
    greRequired?: boolean;
  };
  
  // 申请截止日期筛选
  applicationDeadline?: {
    from?: string;
    to?: string;
  };
  
  // 关键词搜索
  keywords?: string;
  
  // 排序选项
  sortBy?: 'ranking' | 'tuition' | 'deadline' | 'name' | 'updated';
  sortOrder?: 'asc' | 'desc';
  
  // 分页
  page?: number;
  pageSize?: number;
}

// 数据库表结构映射
export interface MajorDatabaseSchema {
  // 主表：专业基本信息
  majors: {
    id: string;
    name: string;
    name_en: string;
    university_id: string;
    university_name: string;
    university_name_en: string;
    location: string;
    country: string;
    region: string;
    qs_ranking: number | null;
    times_ranking: number | null;
    us_news_ranking: number | null;
    degree: string;
    project_intro: string;
    major_direction: string;
    project_category: string;
    admission_time: string;
    duration: string;
    tuition: string;
    project_size: number | null;
    average_gpa: number | null;
    international_student_ratio: number | null;
    gender_ratio: string | null;
    employment_rate: number | null;
    average_salary: string | null;
    source_url: string;
    last_updated: string;
    scraped_at: string;
    data_version: string;
    reliability: string;
    created_at: string;
    updated_at: string;
  };
  
  // 申请要求表
  application_requirements: {
    id: string;
    major_id: string;
    academic_requirements: string; // JSON数组
    language_requirements: string; // JSON对象
    work_experience: string | null; // JSON对象
    other_requirements: string | null; // JSON数组
    created_at: string;
    updated_at: string;
  };
  
  // 申请时间线表
  application_timeline: {
    id: string;
    major_id: string;
    year: string;
    round: string;
    open_date: string | null;
    deadline: string;
    decision_date: string | null;
    note: string | null;
    created_at: string;
    updated_at: string;
  };
  
  // 课程设置表
  coursework: {
    id: string;
    major_id: string;
    course_type: 'core' | 'elective' | 'practical';
    course_name: string;
    course_description: string | null;
    credits: number | null;
    created_at: string;
    updated_at: string;
  };
  
  // 专业方向表
  specializations: {
    id: string;
    major_id: string;
    name: string;
    name_en: string | null;
    description: string | null;
    required_courses: string | null; // JSON数组
    career_prospects: string | null; // JSON数组
    created_at: string;
    updated_at: string;
  };
  
  // 职业信息表
  career_info: {
    id: string;
    major_id: string;
    career_prospects: string; // JSON数组
    top_employers: string | null; // JSON数组
    average_starting_salary: string | null;
    salary_range: string | null;
    job_market_outlook: string | null;
    created_at: string;
    updated_at: string;
  };
  
  // 申请材料表
  application_materials: {
    id: string;
    major_id: string;
    transcripts: boolean;
    personal_statement: boolean;
    recommendation_letters: string; // JSON对象
    resume: boolean;
    portfolio: boolean | null;
    writing_sample: boolean | null;
    interviews: string | null; // JSON对象
    additional_materials: string | null; // JSON数组
    created_at: string;
    updated_at: string;
  };
}

// 导出所有类型
export type {
  CompassEduMajorComplete,
  CompassEduMajorSummary,
  MajorSearchFilters,
  MajorDatabaseSchema
};