// CompassEdu爬虫相关的类型定义

export interface MajorBasicInfo {
  id: string;
  title: string;
  university: string;
  universityLogo?: string;
  detailUrl: string;
  ranking?: {
    qs?: number;
    times?: number;
    usNews?: number;
  };
  location?: string;
  category?: string;
  field?: string;
}

export interface MajorDetailInfo extends MajorBasicInfo {
  // 项目简介信息
  projectInfo: {
    direction?: string;           // 专业方向
    category?: string;           // 项目类别 (如STEM)
    admissionTime?: string;      // 入学时间
    duration?: string;           // 项目时长
    tuition?: string;           // 项目学费
    programSize?: number;        // 项目规模
    averageGPA?: number;         // 平均绩点
    internationalStudents?: string; // 国际学生比例
    genderRatio?: string;        // 男女比例
    employmentRate?: string;     // 就业比例
    averageSalary?: string;      // 平均起薪
  };
  
  // 申请要求
  applicationRequirements?: {
    academicRequirements?: string;  // 学术要求
    languageRequirements?: LanguageRequirement[];  // 语言要求
    applicationDeadlines?: string;   // 申请时间
    additionalRequirements?: string; // 其他要求
  };
  
  // 课程设置
  curriculum?: {
    coreSubjects?: string[];      // 核心课程
    electiveSubjects?: string[];  // 选修课程
    specializations?: string[];   // 细分方向
    practicalComponents?: string[]; // 实践环节
    description?: string;         // 课程描述
  };
  
  // 其他详细信息
  additionalInfo?: {
    programDescription?: string;   // 项目描述
    careerProspects?: string;     // 就业前景
    applicationTips?: string;     // 申请建议
    alumniNetwork?: string;       // 校友网络
  };
  
  // 爬取元数据
  metadata: {
    scrapedAt: Date;
    sourceUrl: string;
    lastUpdated?: Date;
    extractionMethod?: string;    // 提取方法
    pageTextLength?: number;      // 页面文本长度
    pageHtmlLength?: number;      // 页面HTML长度
  };
}

export interface LanguageRequirement {
  type: 'TOEFL' | 'IELTS' | 'GRE' | 'GMAT' | 'PTE' | 'Duolingo' | 'Other';
  required: boolean;
  minScore?: string;
  notes?: string;
}

export interface ScrapingConfig {
  baseUrl: string;
  maxRetries: number;
  delayBetweenRequests: number;
  scrollDelay: number;
  pageTimeout: number;
  userAgent?: string;
  headless: boolean;
  enableResourceBlocking?: boolean;  // 是否启用资源拦截，默认false
  maxScrollAttempts?: number;
  scrollWaitTime?: number;
  detailPageWaitTime?: number;
  maxMajorsToScrape?: number;
}

export interface ScrapingResult {
  success: boolean;
  data?: MajorDetailInfo[];
  error?: string;
  totalScraped: number;
  failedUrls: string[];
  duration: number;
  universityData?: Map<string, { totalMajors: number; majors: MajorDetailInfo[] }>;
}

export interface ScrapingProgress {
  totalMajors: number;
  scrapedMajors: number;
  currentMajor?: string;
  status: 'initializing' | 'scraping_list' | 'scraping_details' | 'completed' | 'error';
  errors: string[];
}