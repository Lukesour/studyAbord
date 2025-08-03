import mongoose, { Schema, Document } from 'mongoose';
import { MajorDetailInfo } from '../types/compass';

// 大学排名信息
const UniversityRankingSchema = new Schema({
  qs: Number,
  times: Number,
  usNews: Number,
  arwu: Number, // 世界大学学术排名
  year: {
    type: Number,
    default: new Date().getFullYear()
  }
}, { _id: false });

// 大学基本信息
const UniversityInfoSchema = new Schema({
  name: {
    type: String,
    required: true,
    index: true
  },
  englishName: String,
  logo: String,
  website: String,
  location: {
    country: String,
    state: String,
    city: String,
    address: String
  },
  establishedYear: Number,
  type: {
    type: String,
    enum: ['public', 'private', 'unknown'],
    default: 'unknown'
  },
  ranking: UniversityRankingSchema,
  description: String
}, { _id: false });

// 专业统计信息
const MajorStatsSchema = new Schema({
  totalMajors: {
    type: Number,
    default: 0
  },
  majorsByCategory: {
    type: Map,
    of: Number,
    default: new Map()
  },
  majorsByField: {
    type: Map,
    of: Number,
    default: new Map()
  },
  averageTuition: String,
  popularMajors: [String]
}, { _id: false });

// 爬取元数据
const ScrapingMetadataSchema = new Schema({
  lastScrapedAt: {
    type: Date,
    default: Date.now
  },
  totalMajorsScraped: {
    type: Number,
    default: 0
  },
  scrapingSource: {
    type: String,
    default: 'compassedu'
  },
  scrapingVersion: {
    type: String,
    default: '2.0'
  },
  dataQuality: {
    completeness: Number, // 数据完整性评分 0-100
    accuracy: Number,     // 数据准确性评分 0-100
    freshness: Number     // 数据新鲜度评分 0-100
  }
}, { _id: false });

// 主要大学文档结构
const UniversitySchema = new Schema({
  // 大学唯一标识
  universityId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  
  // 大学基本信息
  info: {
    type: UniversityInfoSchema,
    required: true
  },
  
  // 专业列表 - 引用Major文档
  majors: [{
    type: Schema.Types.ObjectId,
    ref: 'Major'
  }],
  
  // 专业统计信息
  stats: {
    type: MajorStatsSchema,
    default: {}
  },
  
  // 爬取元数据
  metadata: {
    type: ScrapingMetadataSchema,
    default: {}
  }
}, {
  timestamps: true,
  collection: 'universities'
});

// 创建索引
UniversitySchema.index({ 'info.name': 1 });
UniversitySchema.index({ 'info.location.country': 1 });
UniversitySchema.index({ 'info.ranking.qs': 1 });
UniversitySchema.index({ 'metadata.lastScrapedAt': 1 });
UniversitySchema.index({ 'stats.totalMajors': 1 });

// 实例方法
UniversitySchema.methods.addMajor = function(majorId: string) {
  if (!this.majors.includes(majorId)) {
    this.majors.push(majorId);
    this.stats.totalMajors = this.majors.length;
  }
  return this.save();
};

UniversitySchema.methods.removeMajor = function(majorId: string) {
  this.majors = this.majors.filter((id: any) => id.toString() !== majorId);
  this.stats.totalMajors = this.majors.length;
  return this.save();
};

UniversitySchema.methods.updateStats = async function() {
  const Major = mongoose.model('Major');
  const majors = await Major.find({ _id: { $in: this.majors } });
  
  // 更新统计信息
  const categoryCount = new Map();
  const fieldCount = new Map();
  const tuitions: string[] = [];
  
  majors.forEach((major: any) => {
    // 统计专业类别
    if (major.projectInfo?.category) {
      const category = major.projectInfo.category;
      categoryCount.set(category, (categoryCount.get(category) || 0) + 1);
    }
    
    // 统计专业领域
    if (major.field) {
      const field = major.field;
      fieldCount.set(field, (fieldCount.get(field) || 0) + 1);
    }
    
    // 收集学费信息
    if (major.projectInfo?.tuition) {
      tuitions.push(major.projectInfo.tuition);
    }
  });
  
  this.stats.majorsByCategory = categoryCount;
  this.stats.majorsByField = fieldCount;
  this.stats.totalMajors = majors.length;
  
  // 更新热门专业（按专业数量排序）
  const popularCategories = Array.from(categoryCount.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([category]) => category);
  this.stats.popularMajors = popularCategories;
  
  return this.save();
};

// 静态方法
UniversitySchema.statics.findByCountry = function(country: string) {
  return this.find({ 'info.location.country': new RegExp(country, 'i') });
};

UniversitySchema.statics.findByRanking = function(rankingType: 'qs' | 'times' | 'usNews' | 'arwu', maxRank: number) {
  const query: any = {};
  query[`info.ranking.${rankingType}`] = { $lte: maxRank, $exists: true };
  return this.find(query).sort({ [`info.ranking.${rankingType}`]: 1 });
};

UniversitySchema.statics.searchUniversities = function(searchTerm: string) {
  return this.find({
    $or: [
      { 'info.name': new RegExp(searchTerm, 'i') },
      { 'info.englishName': new RegExp(searchTerm, 'i') },
      { 'info.location.country': new RegExp(searchTerm, 'i') },
      { 'info.location.city': new RegExp(searchTerm, 'i') }
    ]
  });
};

UniversitySchema.statics.getTopUniversitiesByMajorCount = function(limit: number = 10) {
  return this.find({})
    .sort({ 'stats.totalMajors': -1 })
    .limit(limit);
};

// 定义接口
export interface IUniversity extends Document {
  universityId: string;
  info: {
    name: string;
    englishName?: string;
    logo?: string;
    website?: string;
    location?: {
      country?: string;
      state?: string;
      city?: string;
      address?: string;
    };
    establishedYear?: number;
    type?: 'public' | 'private' | 'unknown';
    ranking?: {
      qs?: number;
      times?: number;
      usNews?: number;
      arwu?: number;
      year?: number;
    };
    description?: string;
  };
  majors: string[];
  stats: {
    totalMajors: number;
    majorsByCategory: Map<string, number>;
    majorsByField: Map<string, number>;
    averageTuition?: string;
    popularMajors: string[];
  };
  metadata: {
    lastScrapedAt: Date;
    totalMajorsScraped: number;
    scrapingSource: string;
    scrapingVersion: string;
    dataQuality?: {
      completeness?: number;
      accuracy?: number;
      freshness?: number;
    };
  };
  addMajor(majorId: string): Promise<IUniversity>;
  removeMajor(majorId: string): Promise<IUniversity>;
  updateStats(): Promise<IUniversity>;
}

export interface IUniversityModel extends mongoose.Model<IUniversity> {
  findByCountry(country: string): Promise<IUniversity[]>;
  findByRanking(rankingType: 'qs' | 'times' | 'usNews' | 'arwu', maxRank: number): Promise<IUniversity[]>;
  searchUniversities(searchTerm: string): Promise<IUniversity[]>;
  getTopUniversitiesByMajorCount(limit?: number): Promise<IUniversity[]>;
}

// 导出模型
export const University = mongoose.model<IUniversity, IUniversityModel>('University', UniversitySchema);