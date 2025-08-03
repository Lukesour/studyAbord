// 基础专业信息接口
export interface BaseMajor {
  id: string;
  name: string;
  nameEn: string;
  universityId?: string;
  degree: string;
  duration: string;
  tuition: string;
  requirements: string[];
  description: string;
  category: string;
  employmentRate: number;
  averageSalary: string;
  applicationDeadline: string;
  startDate: string;
  language: string;
  prerequisites: string[];
}

// 扩展专业信息接口
export interface ExtendedMajor extends BaseMajor {
  // 大学信息
  universityName?: string;
  universityNameEn?: string;
  location?: string;
  ranking?: number;
  qsRanking?: number;
  timesRanking?: number;
  usNewsRanking?: number;
  region?: string;
  country?: string;
  
  // 项目详细信息（CompassEdu 格式）
  projectIntro?: string;
  majorDirection?: string;
  projectCategory?: string; // STEM/非STEM
  admissionTime?: string;
  projectSize?: number;
  averageGPA?: number;
  internationalStudentRatio?: number;
  genderRatio?: string;
  
  // 申请要求详细信息
  applicationRequirements?: {
    academicRequirements?: string[];
    languageRequirements?: {
      ielts?: {
        total: number;
        listening?: number;
        reading?: number;
        writing?: number;
        speaking?: number;
      };
      toefl?: {
        total: number;
        requirements?: string;
      };
    };
  };
  
  // 申请时间线
  applicationTimeline?: Array<{
    year: string;
    rounds: Array<{
      round: string;
      openDate?: string;
      deadline: string;
    }>;
  }>;
  
  // 详细学术信息
  coursework?: string[];
  researchAreas?: string[];
  facultyHighlights?: string[];
  
  // 职业发展信息
  careerProspects?: string[];
  internshipOpportunities?: string[];
  alumniNetwork?: string;
  
  // 申请相关信息
  admissionTips?: string[];
  scholarships?: string[];
  
  // 校园生活信息
  campusLife?: string;
  facilities?: string[];
  
  // 元数据
  detailUrl?: string;
  lastUpdated?: string;
  dataSource?: string;
}

// 专业搜索过滤器
export interface MajorFilter {
  search?: string;
  universityId?: string;
  degree?: string;
  category?: string;
  country?: string;
  region?: string;
  tuitionRange?: {
    min?: number;
    max?: number;
  };
  durationRange?: {
    min?: number;
    max?: number;
  };
  employmentRateMin?: number;
  ranking?: {
    type: 'qs' | 'times' | 'usnews';
    min?: number;
    max?: number;
  };
}

// 专业分页结果
export interface MajorPaginationResult {
  data: ExtendedMajor[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  filters?: MajorFilter;
}

// 专业统计信息
export interface MajorStatistics {
  totalMajors: number;
  categoryCounts: { [category: string]: number };
  countryCounts: { [country: string]: number };
  degreeCounts: { [degree: string]: number };
  averageEmploymentRate: number;
  topUniversities: Array<{
    universityId: string;
    universityName: string;
    majorCount: number;
  }>;
}

// 专业比较接口
export interface MajorComparison {
  majors: ExtendedMajor[];
  comparisonFields: string[];
  similarities: string[];
  differences: { [field: string]: any[] };
}

// 专业推荐接口
export interface MajorRecommendation {
  major: ExtendedMajor;
  score: number;
  reasons: string[];
  matchingCriteria: string[];
}

// 用户偏好接口（用于推荐系统）
export interface UserPreferences {
  interestedCategories: string[];
  preferredCountries: string[];
  budgetRange?: {
    min: number;
    max: number;
  };
  degreeLevel: string[];
  careerGoals: string[];
  academicBackground: string[];
  languagePreference: string[];
}

// API响应接口
export interface MajorApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  timestamp: string;
}

// 专业详情页面数据接口
export interface MajorDetailPageData {
  major: ExtendedMajor;
  relatedMajors: ExtendedMajor[];
  universityInfo?: any;
  applicationTimeline?: Array<{
    date: string;
    event: string;
    description: string;
  }>;
  admissionStatistics?: {
    acceptanceRate: number;
    averageGPA: number;
    averageTestScores: { [test: string]: number };
    internationalStudentRatio: number;
  };
}

// 专业数据导入/导出接口
export interface MajorDataImport {
  majors: ExtendedMajor[];
  metadata: {
    source: string;
    importDate: string;
    totalRecords: number;
    successfulImports: number;
    failedImports: number;
    errors?: string[];
  };
}

// 专业数据验证规则
export interface MajorValidationRules {
  required: string[];
  optional: string[];
  formats: { [field: string]: RegExp };
  ranges: { [field: string]: { min?: number; max?: number } };
  enums: { [field: string]: string[] };
}

// 默认验证规则
export const defaultMajorValidationRules: MajorValidationRules = {
  required: ['id', 'name', 'nameEn', 'degree', 'category', 'description'],
  optional: ['universityId', 'duration', 'tuition', 'requirements', 'prerequisites'],
  formats: {
    id: /^[a-zA-Z0-9_-]+$/,
    tuition: /^[\$£€¥]?[\d,]+(\.\d{2})?$/,
    duration: /^\d+(\.\d+)?\s*(年|年制|months?|years?)$/i
  },
  ranges: {
    employmentRate: { min: 0, max: 100 },
    ranking: { min: 1, max: 1000 }
  },
  enums: {
    degree: ['bachelor', 'master', 'phd', 'diploma', 'certificate'],
    category: ['商科', '工程技术', '理科', '社科', '医学', '艺术', '法律', '教育', '其他'],
    language: ['英语', '中文', '法语', '德语', '西班牙语', '日语', '韩语', '其他']
  }
};

// 专业数据处理工具类型
export interface MajorDataProcessor {
  validate(major: Partial<ExtendedMajor>): { isValid: boolean; errors: string[] };
  normalize(major: Partial<ExtendedMajor>): ExtendedMajor;
  merge(existing: ExtendedMajor, updates: Partial<ExtendedMajor>): ExtendedMajor;
  compare(major1: ExtendedMajor, major2: ExtendedMajor): MajorComparison;
  recommend(preferences: UserPreferences, majors: ExtendedMajor[]): MajorRecommendation[];
}

// 专业搜索引擎接口
export interface MajorSearchEngine {
  search(query: string, filters?: MajorFilter): Promise<ExtendedMajor[]>;
  suggest(partial: string): Promise<string[]>;
  index(majors: ExtendedMajor[]): Promise<void>;
  reindex(): Promise<void>;
}

// 专业数据同步接口
export interface MajorDataSync {
  sync(source: string): Promise<MajorDataImport>;
  schedule(cronExpression: string, source: string): void;
  getLastSyncStatus(): Promise<{ date: string; status: string; details: any }>;
}