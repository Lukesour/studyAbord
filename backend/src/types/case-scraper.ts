/**
 * 案例爬虫相关类型定义
 */

// 基本案例信息（从列表页提取）
export interface CaseBasicInfo {
  id: string;
  title: string;
  detailUrl: string;
  university: string;
  universityLogo?: string;
  major: string;
  studentBackground: string; // 学生背景简述
  gpa?: number;
  admissionResult: 'offer' | 'reject' | 'waitlist';
  admissionYear: string;
}

// 详细案例信息（从详情页提取）
export interface CaseDetailInfo extends CaseBasicInfo {
  // 兼容现有数据结构的字段
  studentName?: string; // 学生姓名
  basicBackground?: string; // 基本背景
  mainExperiences?: string[]; // 主要经历数组
  
  // 学生详细背景
  studentInfo?: {
    university?: string; // 本科院校
    major?: string; // 本科专业
    degree?: string; // 学历层次：应届生、已毕业、其他
    gpa?: number;
    workExperience?: string; // 工作经验年限
  };

  // 考试成绩
  testScores?: {
    ielts?: number;
    toefl?: number;
    gre?: number;
    gmat?: number;
    otherScores?: Record<string, string | number>; // 其他考试成绩
  };

  // 背景经历
  experiences?: {
    workExperience?: string; // 工作经历详情
    internshipExperience?: string; // 实习经历
    researchExperience?: string; // 科研经历
    extracurricularActivities?: string; // 课外活动
    awardsHonors?: string; // 获奖荣誉
  };

  // 申请详情
  applicationDetails?: {
    applicationRound?: string; // 申请轮次
    personalStatementHighlights?: string; // 个人陈述亮点
    recommendationLetters?: string; // 推荐信情况
    applicationTimeline?: string; // 申请时间线
    interviewExperience?: string; // 面试经历
  };

  // 其他信息
  additionalInfo?: {
    scholarshipInfo?: string; // 奖学金信息
    visaProcess?: string; // 签证流程
    preparationAdvice?: string; // 申请建议
  };

  // 元数据
  metadata?: {
    scrapedAt: string;
    sourceUrl: string;
    extractionMethod: string;
    dataQualityScore: number; // 数据质量评分 0-1
  };
}

// 爬虫配置
export interface CaseScrapingConfig {
  baseUrl: string;
  maxRetries: number;
  delayBetweenRequests: number;
  scrollDelay: number;
  pageTimeout: number;
  headless: boolean;
  enableResourceBlocking: boolean;
  userAgent: string;
  maxCasesToScrape?: number; // 最大爬取案例数
  maxScrollAttempts?: number; // 最大滚动次数
}

// 爬虫进度
export interface CaseScrapingProgress {
  totalCases: number;
  scrapedCases: number;
  currentCase?: string;
  status: 'initializing' | 'scraping_list' | 'scraping_details' | 'completed' | 'error' | 'stopped';
  errors: string[];
  startTime?: Date;
  estimatedTimeRemaining?: number; // 预估剩余时间（秒）
}

// 爬虫结果
export interface CaseScrapingResult {
  success: boolean;
  data?: CaseDetailInfo[];
  totalScraped: number;
  failedUrls: string[];
  duration: number; // 总耗时（毫秒）
  error?: string;
  statistics?: {
    universitiesFound: number;
    majorsFound: number;
    offerCases: number;
    rejectCases: number;
    waitlistCases: number;
  };
}

// 数据库存储相关类型
export interface UniversityRecord {
  id?: number;
  name: string;
  nameEn?: string;
  logoUrl?: string;
  country?: string;
  region?: string;
  qsRanking?: number;
  timesRanking?: number;
  usNewsRanking?: number;
  website?: string;
}

export interface MajorRecord {
  id?: number;
  universityId: number;
  name: string;
  nameEn?: string;
  degreeType?: string;
  category?: string;
  subcategory?: string;
}

export interface AdmissionCaseRecord {
  id?: number;
  universityId: number;
  majorId: number;
  title: string;
  caseUrl: string;
  studentUniversity?: string;
  studentMajor?: string;
  studentDegree?: string;
  gpa?: number;
  ieltsScore?: number;
  toeflScore?: number;
  greScore?: number;
  gmatScore?: number;
  otherScores?: Record<string, any>;
  workExperience?: string;
  internshipExperience?: string;
  researchExperience?: string;
  extracurricularActivities?: string;
  awardsHonors?: string;
  admissionResult: string;
  admissionYear?: string;
  applicationRound?: string;
  personalStatementHighlights?: string;
  recommendationLetters?: string;
  applicationTimeline?: string;
  interviewExperience?: string;
  scholarshipInfo?: string;
  visaProcess?: string;
  preparationAdvice?: string;
  dataQualityScore?: number;
}

export interface CaseTagRecord {
  id?: number;
  caseId: number;
  tagName: string;
  tagCategory?: string;
}

export interface ScrapingTaskRecord {
  id?: number;
  taskType: string;
  status: string;
  startTime?: Date;
  endTime?: Date;
  totalCases?: number;
  scrapedCases?: number;
  failedCases?: number;
  errorMessage?: string;
  config?: Record<string, any>;
}

// API响应类型
export interface CaseApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  pagination?: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

// 案例搜索过滤器
export interface CaseSearchFilters {
  keywords?: string;
  universities?: number[];
  majors?: number[];
  countries?: string[];
  admissionResult?: 'offer' | 'reject' | 'waitlist';
  gpaMin?: number;
  gpaMax?: number;
  admissionYear?: string;
  studentDegree?: string;
  testScoreMin?: Record<string, number>; // { ielts: 7.0, toefl: 100 }
  testScoreMax?: Record<string, number>;
}

// 案例统计信息
export interface CaseStatistics {
  totalCases: number;
  offerRate: number;
  averageGpa: number;
  topUniversities: Array<{ name: string; count: number }>;
  topMajors: Array<{ name: string; count: number }>;
  testScoreDistribution: {
    ielts: Record<string, number>;
    toefl: Record<string, number>;
    gre: Record<string, number>;
    gmat: Record<string, number>;
  };
  admissionTrends: Array<{ year: string; offerCount: number; totalCount: number }>;
}