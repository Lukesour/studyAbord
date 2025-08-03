import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  MapPin, 
  Clock, 
  DollarSign, 
  GraduationCap, 
  BookOpen,
  Users,
  TrendingUp,
  Calendar,
  Globe,
  CheckCircle,
  AlertCircle,
  Building,
  Award,
  Briefcase,
  Target,
  Star,
  Info,
  FileText,
  Languages,
  BarChart3,
  PieChart,
  Timer,
  School
} from 'lucide-react';
import { majorsAPI, universitiesAPI } from '../services/api';

// 扩展的专业接口，支持 CompassEdu 格式
interface ExtendedMajor {
  id: string;
  name: string;
  nameEn: string;
  universityId: string;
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
  
  // 大学信息
  universityName?: string;
  universityNameEn?: string;
  location?: string;
  ranking?: number;
  qsRanking?: number;
  region?: string;
  country?: string;
  
  // 项目详细信息
  projectIntro?: string;
  majorDirection?: string;
  projectCategory?: string;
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

interface University {
  id: string;
  name: string;
  nameEn: string;
  country: string;
  city: string;
  ranking: number;
  logo: string;
}

const EnhancedMajorDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [major, setMajor] = useState<ExtendedMajor | null>(null);
  const [university, setUniversity] = useState<University | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    const fetchMajorDetail = async () => {
      if (!id) return;
      
      try {
        setLoading(true);
        const response = await majorsAPI.getById(id);
        
        if (response.data.success && response.data.data) {
          const majorData = response.data.data;
          setMajor(majorData);
          
          // Fetch university info if needed
          if (majorData.universityId && !majorData.universityName) {
            const uniResponse = await universitiesAPI.getById(majorData.universityId);
            if (uniResponse.data.success && uniResponse.data.data) {
              setUniversity(uniResponse.data.data);
            }
          }
        } else {
          setError(response.data.message || '获取专业信息失败');
        }
      } catch (err: any) {
        setError(err.response?.data?.message || '获取专业详情失败');
      } finally {
        setLoading(false);
      }
    };

    fetchMajorDetail();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error || !major) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">专业不存在</h1>
          <p className="text-gray-600 mb-6">{error || '未找到相关专业信息'}</p>
          <button
            onClick={() => navigate('/majors')}
            className="bg-primary-600 text-white px-6 py-2 rounded-lg hover:bg-primary-700 transition-colors"
          >
            返回专业列表
          </button>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'overview', name: '项目概览', icon: Info },
    { id: 'requirements', name: '申请要求', icon: FileText },
    { id: 'timeline', name: '申请时间', icon: Calendar },
    { id: 'courses', name: '课程设置', icon: BookOpen },
    { id: 'career', name: '职业发展', icon: Briefcase },
    { id: 'campus', name: '校园生活', icon: School }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            返回
          </button>
          
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
            <div className="flex-1">
              <div className="flex items-center mb-2">
                <h1 className="text-3xl font-bold text-gray-900 mr-4">
                  {major.name}
                </h1>
                {major.projectCategory && (
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    major.projectCategory === 'STEM' 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-blue-100 text-blue-800'
                  }`}>
                    {major.projectCategory}
                  </span>
                )}
              </div>
              
              <p className="text-xl text-gray-600 mb-2">{major.nameEn}</p>
              
              <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
                <div className="flex items-center">
                  <Building className="w-4 h-4 mr-1" />
                  {major.universityName || university?.name}
                </div>
                <div className="flex items-center">
                  <MapPin className="w-4 h-4 mr-1" />
                  {major.location || `${university?.city}, ${university?.country}`}
                </div>
                {major.ranking && (
                  <div className="flex items-center">
                    <Star className="w-4 h-4 mr-1" />
                    QS排名: {major.ranking}
                  </div>
                )}
              </div>
            </div>
            
            {/* 关键指标 */}
            <div className="mt-6 lg:mt-0 lg:ml-8">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <div className="text-2xl font-bold text-primary-600">{major.employmentRate}%</div>
                  <div className="text-xs text-gray-600">就业率</div>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <div className="text-2xl font-bold text-green-600">{major.averageSalary}</div>
                  <div className="text-xs text-gray-600">平均起薪</div>
                </div>
                {major.projectSize && (
                  <div className="bg-gray-50 rounded-lg p-3 text-center">
                    <div className="text-2xl font-bold text-blue-600">{major.projectSize}</div>
                    <div className="text-xs text-gray-600">项目规模</div>
                  </div>
                )}
                {major.averageGPA && (
                  <div className="bg-gray-50 rounded-lg p-3 text-center">
                    <div className="text-2xl font-bold text-purple-600">{major.averageGPA}</div>
                    <div className="text-xs text-gray-600">平均GPA</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-8 overflow-x-auto">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'border-primary-500 text-primary-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <Icon className="w-4 h-4 mr-2" />
                  {tab.name}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Tab Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'overview' && <OverviewTab major={major} />}
        {activeTab === 'requirements' && <RequirementsTab major={major} />}
        {activeTab === 'timeline' && <TimelineTab major={major} />}
        {activeTab === 'courses' && <CoursesTab major={major} />}
        {activeTab === 'career' && <CareerTab major={major} />}
        {activeTab === 'campus' && <CampusTab major={major} />}
      </div>
    </div>
  );
};

// 项目概览标签页
const OverviewTab: React.FC<{ major: ExtendedMajor }> = ({ major }) => (
  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
    <div className="lg:col-span-2 space-y-6">
      {/* 项目简介 */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">项目简介</h3>
        <p className="text-gray-700 leading-relaxed">
          {major.projectIntro || major.description}
        </p>
      </div>

      {/* 项目特色 */}
      {major.researchAreas && major.researchAreas.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">研究领域</h3>
          <div className="grid grid-cols-2 gap-3">
            {major.researchAreas.map((area, index) => (
              <div key={index} className="flex items-center">
                <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                <span className="text-gray-700">{area}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 师资亮点 */}
      {major.facultyHighlights && major.facultyHighlights.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">师资亮点</h3>
          <div className="space-y-2">
            {major.facultyHighlights.map((highlight, index) => (
              <div key={index} className="flex items-center">
                <Star className="w-4 h-4 text-yellow-500 mr-2" />
                <span className="text-gray-700">{highlight}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>

    <div className="space-y-6">
      {/* 基本信息 */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">基本信息</h3>
        <div className="space-y-3">
          <div className="flex justify-between">
            <span className="text-gray-600">专业方向</span>
            <span className="font-medium">{major.majorDirection || major.category}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">学位类型</span>
            <span className="font-medium">{major.degree}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">项目时长</span>
            <span className="font-medium">{major.duration}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">入学时间</span>
            <span className="font-medium">{major.admissionTime || major.startDate}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">项目学费</span>
            <span className="font-medium text-green-600">{major.tuition}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">授课语言</span>
            <span className="font-medium">{major.language}</span>
          </div>
        </div>
      </div>

      {/* 统计数据 */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">项目统计</h3>
        <div className="space-y-4">
          {major.projectSize && (
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-gray-600">项目规模</span>
                <span className="font-medium">{major.projectSize}人</span>
              </div>
            </div>
          )}
          
          {major.averageGPA && (
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-gray-600">平均成绩</span>
                <span className="font-medium">{major.averageGPA}</span>
              </div>
            </div>
          )}
          
          {major.internationalStudentRatio && (
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-gray-600">国际学生</span>
                <span className="font-medium">{major.internationalStudentRatio}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-blue-600 h-2 rounded-full" 
                  style={{ width: `${major.internationalStudentRatio}%` }}
                ></div>
              </div>
            </div>
          )}
          
          {major.genderRatio && (
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-gray-600">男女比例</span>
                <span className="font-medium">{major.genderRatio}</span>
              </div>
            </div>
          )}
          
          <div>
            <div className="flex justify-between mb-1">
              <span className="text-gray-600">就业比例</span>
              <span className="font-medium">{major.employmentRate}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-green-600 h-2 rounded-full" 
                style={{ width: `${major.employmentRate}%` }}
              ></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

// 申请要求标签页
const RequirementsTab: React.FC<{ major: ExtendedMajor }> = ({ major }) => (
  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
    {/* 学术要求 */}
    <div className="bg-white rounded-lg shadow p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">学术要求</h3>
      <div className="space-y-3">
        {major.applicationRequirements?.academicRequirements?.map((req, index) => (
          <div key={index} className="flex items-start">
            <CheckCircle className="w-5 h-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
            <span className="text-gray-700">{req}</span>
          </div>
        )) || major.requirements.map((req, index) => (
          <div key={index} className="flex items-start">
            <CheckCircle className="w-5 h-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
            <span className="text-gray-700">{req}</span>
          </div>
        ))}
      </div>
      
      {major.prerequisites && major.prerequisites.length > 0 && (
        <div className="mt-6">
          <h4 className="font-medium text-gray-900 mb-3">先修课程</h4>
          <div className="grid grid-cols-1 gap-2">
            {major.prerequisites.map((prereq, index) => (
              <div key={index} className="bg-gray-50 rounded px-3 py-2 text-sm text-gray-700">
                {prereq}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>

    {/* 语言要求 */}
    <div className="bg-white rounded-lg shadow p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">语言要求</h3>
      
      {major.applicationRequirements?.languageRequirements ? (
        <div className="space-y-6">
          {major.applicationRequirements.languageRequirements.ielts && (
            <div>
              <h4 className="font-medium text-gray-900 mb-3">雅思 (IELTS)</h4>
              <div className="bg-blue-50 rounded-lg p-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-sm text-gray-600">总分</span>
                    <div className="text-2xl font-bold text-blue-600">
                      {major.applicationRequirements.languageRequirements.ielts.total}
                    </div>
                  </div>
                  <div className="space-y-1">
                    {major.applicationRequirements.languageRequirements.ielts.listening && (
                      <div className="flex justify-between text-sm">
                        <span>听力</span>
                        <span className="font-medium">{major.applicationRequirements.languageRequirements.ielts.listening}</span>
                      </div>
                    )}
                    {major.applicationRequirements.languageRequirements.ielts.reading && (
                      <div className="flex justify-between text-sm">
                        <span>阅读</span>
                        <span className="font-medium">{major.applicationRequirements.languageRequirements.ielts.reading}</span>
                      </div>
                    )}
                    {major.applicationRequirements.languageRequirements.ielts.writing && (
                      <div className="flex justify-between text-sm">
                        <span>写作</span>
                        <span className="font-medium">{major.applicationRequirements.languageRequirements.ielts.writing}</span>
                      </div>
                    )}
                    {major.applicationRequirements.languageRequirements.ielts.speaking && (
                      <div className="flex justify-between text-sm">
                        <span>口语</span>
                        <span className="font-medium">{major.applicationRequirements.languageRequirements.ielts.speaking}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
          
          {major.applicationRequirements.languageRequirements.toefl && (
            <div>
              <h4 className="font-medium text-gray-900 mb-3">托福 (TOEFL)</h4>
              <div className="bg-green-50 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm text-gray-600">总分</span>
                    <div className="text-2xl font-bold text-green-600">
                      {major.applicationRequirements.languageRequirements.toefl.total}
                    </div>
                  </div>
                  <div className="text-sm text-gray-600">
                    {major.applicationRequirements.languageRequirements.toefl.requirements}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="text-gray-600">
          <p>具体语言要求请参考学校官网或咨询招生办公室。</p>
        </div>
      )}
      
      {/* 申请建议 */}
      {major.admissionTips && major.admissionTips.length > 0 && (
        <div className="mt-6">
          <h4 className="font-medium text-gray-900 mb-3">申请建议</h4>
          <div className="space-y-2">
            {major.admissionTips.map((tip, index) => (
              <div key={index} className="flex items-start">
                <Target className="w-4 h-4 text-orange-500 mr-2 mt-0.5 flex-shrink-0" />
                <span className="text-sm text-gray-700">{tip}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  </div>
);

// 申请时间线标签页
const TimelineTab: React.FC<{ major: ExtendedMajor }> = ({ major }) => (
  <div className="space-y-8">
    {major.applicationTimeline && major.applicationTimeline.length > 0 ? (
      major.applicationTimeline.map((yearData, yearIndex) => (
        <div key={yearIndex} className="bg-white rounded-lg shadow p-6">
          <h3 className="text-xl font-semibold text-gray-900 mb-6">{yearData.year}</h3>
          
          <div className="space-y-4">
            {yearData.rounds.map((round, roundIndex) => (
              <div key={roundIndex} className="border-l-4 border-primary-500 pl-6 pb-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-gray-900">{round.round}</h4>
                  <span className="text-sm text-gray-500">
                    截止日期: {round.deadline}
                  </span>
                </div>
                {round.openDate && (
                  <p className="text-sm text-gray-600">
                    开放时间: {round.openDate}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      ))
    ) : (
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">申请截止日期</h3>
        <div className="flex items-center">
          <Calendar className="w-5 h-5 text-primary-500 mr-3" />
          <span className="text-gray-700">{major.applicationDeadline}</span>
        </div>
      </div>
    )}
    
    {/* 奖学金信息 */}
    {major.scholarships && major.scholarships.length > 0 && (
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">奖学金机会</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {major.scholarships.map((scholarship, index) => (
            <div key={index} className="flex items-center bg-yellow-50 rounded-lg p-3">
              <Award className="w-5 h-5 text-yellow-500 mr-3" />
              <span className="text-gray-700">{scholarship}</span>
            </div>
          ))}
        </div>
      </div>
    )}
  </div>
);

// 课程设置标签页
const CoursesTab: React.FC<{ major: ExtendedMajor }> = ({ major }) => (
  <div className="space-y-8">
    {major.coursework && major.coursework.length > 0 ? (
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-6">核心课程</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {major.coursework.map((course, index) => (
            <div key={index} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start">
                <BookOpen className="w-5 h-5 text-primary-500 mr-3 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">{course}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    ) : (
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">课程信息</h3>
        <p className="text-gray-600">详细课程设置请参考学校官网或联系招生办公室。</p>
      </div>
    )}
  </div>
);

// 职业发展标签页
const CareerTab: React.FC<{ major: ExtendedMajor }> = ({ major }) => (
  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
    {/* 职业前景 */}
    <div className="bg-white rounded-lg shadow p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">职业前景</h3>
      {major.careerProspects && major.careerProspects.length > 0 ? (
        <div className="space-y-3">
          {major.careerProspects.map((career, index) => (
            <div key={index} className="flex items-center">
              <Briefcase className="w-4 h-4 text-blue-500 mr-3" />
              <span className="text-gray-700">{career}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-gray-600">就业前景广阔，具体职业方向请咨询相关部门。</p>
      )}
    </div>

    {/* 实习机会 */}
    <div className="bg-white rounded-lg shadow p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">实习机会</h3>
      {major.internshipOpportunities && major.internshipOpportunities.length > 0 ? (
        <div className="space-y-3">
          {major.internshipOpportunities.map((internship, index) => (
            <div key={index} className="flex items-center">
              <Building className="w-4 h-4 text-green-500 mr-3" />
              <span className="text-gray-700">{internship}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-gray-600">学校提供丰富的实习机会，具体信息请咨询就业指导中心。</p>
      )}
    </div>

    {/* 校友网络 */}
    {major.alumniNetwork && (
      <div className="lg:col-span-2 bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">校友网络</h3>
        <p className="text-gray-700 leading-relaxed">{major.alumniNetwork}</p>
      </div>
    )}
  </div>
);

// 校园生活标签页
const CampusTab: React.FC<{ major: ExtendedMajor }> = ({ major }) => (
  <div className="space-y-8">
    {/* 校园生活 */}
    {major.campusLife && (
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">校园生活</h3>
        <p className="text-gray-700 leading-relaxed">{major.campusLife}</p>
      </div>
    )}

    {/* 设施设备 */}
    {major.facilities && major.facilities.length > 0 && (
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">设施设备</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {major.facilities.map((facility, index) => (
            <div key={index} className="flex items-center bg-gray-50 rounded-lg p-3">
              <CheckCircle className="w-5 h-5 text-green-500 mr-3" />
              <span className="text-gray-700">{facility}</span>
            </div>
          ))}
        </div>
      </div>
    )}

    {/* 数据来源 */}
    {major.dataSource && (
      <div className="bg-gray-50 rounded-lg p-4">
        <div className="flex items-center justify-between text-sm text-gray-600">
          <span>数据来源: {major.dataSource}</span>
          {major.lastUpdated && (
            <span>最后更新: {new Date(major.lastUpdated).toLocaleDateString()}</span>
          )}
        </div>
      </div>
    )}
  </div>
);

export default EnhancedMajorDetail;