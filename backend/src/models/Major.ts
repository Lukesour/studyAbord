import mongoose, { Schema, Document } from 'mongoose';
import { MajorDetailInfo, LanguageRequirement } from '../types/compass';

// 语言要求子文档
const LanguageRequirementSchema = new Schema({
  type: {
    type: String,
    enum: ['TOEFL', 'IELTS', 'GRE', 'GMAT', 'PTE', 'Duolingo', 'Other'],
    required: true
  },
  required: {
    type: Boolean,
    required: true
  },
  minScore: String,
  notes: String
}, { _id: false });

// 排名信息子文档
const RankingSchema = new Schema({
  qs: Number,
  times: Number,
  usNews: Number
}, { _id: false });

// 项目信息子文档
const ProjectInfoSchema = new Schema({
  direction: String,
  category: String,
  admissionTime: String,
  duration: String,
  tuition: String,
  programSize: Number,
  averageGPA: Number,
  internationalStudents: String,
  genderRatio: String,
  employmentRate: String,
  averageSalary: String
}, { _id: false });

// 申请要求子文档
const ApplicationRequirementsSchema = new Schema({
  academicRequirements: String,
  languageRequirements: [LanguageRequirementSchema],
  applicationDeadlines: String,
  additionalRequirements: String
}, { _id: false });

// 课程设置子文档
const CurriculumSchema = new Schema({
  coreSubjects: [String],
  electiveSubjects: [String],
  specializations: [String],
  practicalComponents: [String],
  description: String
}, { _id: false });

// 其他信息子文档
const AdditionalInfoSchema = new Schema({
  programDescription: String,
  careerProspects: String,
  applicationTips: String,
  alumniNetwork: String
}, { _id: false });

// 元数据子文档
const MetadataSchema = new Schema({
  scrapedAt: {
    type: Date,
    required: true,
    default: Date.now
  },
  sourceUrl: {
    type: String,
    required: true
  },
  lastUpdated: Date
}, { _id: false });

// 主要专业文档
const MajorSchema = new Schema({
  // 基本信息
  id: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  title: {
    type: String,
    required: true,
    index: true
  },
  university: {
    type: String,
    required: true,
    index: true
  },
  universityLogo: String,
  detailUrl: {
    type: String,
    required: true
  },
  ranking: RankingSchema,
  location: String,
  category: String,
  field: String,

  // 详细信息
  projectInfo: ProjectInfoSchema,
  applicationRequirements: ApplicationRequirementsSchema,
  curriculum: CurriculumSchema,
  additionalInfo: AdditionalInfoSchema,

  // 元数据
  metadata: {
    type: MetadataSchema,
    required: true
  }
}, {
  timestamps: true,
  collection: 'majors'
});

// 创建索引
MajorSchema.index({ university: 1, title: 1 });
MajorSchema.index({ 'ranking.qs': 1 });
MajorSchema.index({ 'projectInfo.category': 1 });
MajorSchema.index({ 'metadata.scrapedAt': 1 });

// 添加实例方法
MajorSchema.methods.updateFromScrapedData = function(scrapedData: MajorDetailInfo) {
  // 更新所有字段
  Object.assign(this, scrapedData);
  this.metadata.lastUpdated = new Date();
  return this.save();
};

// 添加静态方法
MajorSchema.statics.findByUniversity = function(university: string) {
  return this.find({ university: new RegExp(university, 'i') });
};

MajorSchema.statics.findByRanking = function(rankingType: 'qs' | 'times' | 'usNews', maxRank: number) {
  const query: any = {};
  query[`ranking.${rankingType}`] = { $lte: maxRank };
  return this.find(query).sort({ [`ranking.${rankingType}`]: 1 });
};

MajorSchema.statics.searchMajors = function(searchTerm: string) {
  return this.find({
    $or: [
      { title: new RegExp(searchTerm, 'i') },
      { university: new RegExp(searchTerm, 'i') },
      { 'projectInfo.direction': new RegExp(searchTerm, 'i') },
      { 'projectInfo.category': new RegExp(searchTerm, 'i') }
    ]
  });
};

// 定义接口
export interface IMajor extends Document {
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
  projectInfo?: any;
  applicationRequirements?: any;
  curriculum?: any;
  additionalInfo?: any;
  metadata: any;
  updateFromScrapedData(scrapedData: MajorDetailInfo): Promise<IMajor>;
}

export interface IMajorModel extends mongoose.Model<IMajor> {
  findByUniversity(university: string): Promise<IMajor[]>;
  findByRanking(rankingType: 'qs' | 'times' | 'usNews', maxRank: number): Promise<IMajor[]>;
  searchMajors(searchTerm: string): Promise<IMajor[]>;
}

// 导出模型
export const Major = mongoose.model<IMajor, IMajorModel>('Major', MajorSchema);