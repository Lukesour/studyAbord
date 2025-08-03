// 用户相关类型
export interface User {
  id: string;
  phone: string;
  name?: string;
  avatar?: string;
  createdAt: Date;
}

// 学校相关类型
export interface University {
  id: string;
  name: string;
  nameEn: string;
  country: string;
  city: string;
  ranking?: number;
  logo?: string;
  description: string;
  website?: string;
}

// 专业相关类型
export interface Major {
  id: string;
  name: string;
  nameEn: string;
  universityId: string;
  university?: University;
  degree: 'bachelor' | 'master' | 'phd';
  duration: string;
  tuition?: string;
  requirements: string[];
  description: string;
}

// 申请案例类型
export interface ApplicationCase {
  id: string;
  userId: string;
  user?: User;
  universityId: string;
  university?: University;
  majorId: string;
  major?: Major;
  studentName: string;
  studentBackground: string;
  universityEn: string;
  majorEn: string;
  degree: string;
  country: string;
  gpa: number;
  toefl?: number;
  ielts?: number;
  gre?: number;
  gmat?: number;
  workExperience: string;
  internships: string[];
  competitions: string[];
  researchExperience: string[];
  publications: string[];
  result: 'accepted' | 'rejected' | 'waitlisted';
  year: number;
  applicationSeason: string;
  story: string;
  tips: string;
  timeline: Array<{
    date: string;
    event: string;
  }>;
  advisor: string;
  advisorComment: string;
  tags: string[];
  difficulty: string;
  successRate: string;
  similarCases: string[];
}

// 顾问类型
export interface Advisor {
  id: string;
  name: string;
  avatar?: string;
  title: string;
  experience: number;
  specialties: string[];
  education: string[];
  successCases: number;
  rating: number;
  introduction: string;
}

// 背景提升服务类型
export interface BackgroundService {
  id: string;
  type: 'internship' | 'competition' | 'research' | 'volunteer';
  title: string;
  company?: string;
  description: string;
  duration: string;
  requirements: string[];
  benefits: string[];
  price?: number;
  deadline?: Date;
  isActive: boolean;
}

// 留学资讯类型
export interface Article {
  id: string;
  title: string;
  abstract: string;
  content: string;
  author: string;
  category: 'experience' | 'analysis' | 'news' | 'guide';
  tags: string[];
  readCount: number;
  publishedAt: Date;
  coverImage?: string;
}

// API响应类型
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

// 分页类型
export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext?: boolean;
    hasPrev?: boolean;
  };
  message?: string;
}