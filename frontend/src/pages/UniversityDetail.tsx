import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  MapPin, 
  Star, 
  ExternalLink, 
  Users, 
  GraduationCap, 
  Calendar,
  Globe,
  Building,
  TrendingUp,
  Award,
  BookOpen,
  Filter,
  Clock,
  DollarSign
} from 'lucide-react';
import { universitiesAPI } from '../services/api';

interface University {
  id: string;
  name: string;
  nameEn: string;
  country: string;
  city: string;
  state?: string;
  ranking: number;
  qsRanking2025?: number;
  logo: string;
  description: string;
  majors: number;
  students: number;
  acceptanceRate: number;
  tuition: string;
  website: string;
  founded: number;
  type: string;
  region: string;
  continent: string;
}

const UniversityDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [university, setUniversity] = useState<University | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Majors related state
  const [majors, setMajors] = useState<any[]>([]);
  const [majorsLoading, setMajorsLoading] = useState(false);
  const [selectedDegree, setSelectedDegree] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [majorsPagination, setMajorsPagination] = useState({
    page: 1,
    limit: 6,
    total: 0,
    totalPages: 0
  });

  // Fetch university majors
  const fetchMajors = async () => {
    if (!id) return;
    
    try {
      setMajorsLoading(true);
      const response = await universitiesAPI.getMajors(id, {
        page: majorsPagination.page,
        limit: majorsPagination.limit,
        degree: selectedDegree !== 'all' ? selectedDegree : undefined,
        category: selectedCategory !== 'all' ? selectedCategory : undefined
      });
      
      if (response.data.success && response.data.data) {
        setMajors(response.data.data);
        if (response.data.pagination) {
          setMajorsPagination(response.data.pagination);
        }
      }
    } catch (error) {
      console.error('Fetch majors error:', error);
    } finally {
      setMajorsLoading(false);
    }
  };

  useEffect(() => {
    const fetchUniversity = async () => {
      if (!id) return;
      
      try {
        setLoading(true);
        const response = await universitiesAPI.getById(id);
        if (response.data.success && response.data.data) {
          setUniversity(response.data.data);
        }
      } catch (err: any) {
        setError(err.response?.data?.message || '获取院校详情失败');
      } finally {
        setLoading(false);
      }
    };

    fetchUniversity();
  }, [id]);

  useEffect(() => {
    if (id) {
      fetchMajors();
    }
  }, [id, majorsPagination.page, selectedDegree, selectedCategory]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error || !university) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 mb-4">
            <p>{error || '院校不存在'}</p>
          </div>
          <button 
            onClick={() => navigate('/universities')}
            className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700"
          >
            返回院校列表
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <button
            onClick={() => navigate('/universities')}
            className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            返回院校列表
          </button>
          
          <div className="flex items-start space-x-6">
            <div className="w-24 h-24 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-xl flex items-center justify-center flex-shrink-0">
              <span className="text-indigo-600 font-bold text-2xl">
                #{university.ranking}
              </span>
            </div>
            
            <div className="flex-1">
              <div className="flex items-start justify-between">
                <div>
                  <h1 className="text-3xl font-bold text-gray-900 mb-2">
                    {university.name}
                  </h1>
                  <p className="text-xl text-gray-600 mb-3">{university.nameEn}</p>
                  <div className="flex items-center text-gray-500 mb-4">
                    <MapPin className="w-5 h-5 mr-2" />
                    {university.country} · {university.city}
                    {university.state && ` · ${university.state}`}
                  </div>
                </div>
                
                <div className="flex flex-col items-end space-y-2">
                  <div className="flex items-center bg-yellow-50 text-yellow-700 px-3 py-2 rounded-full">
                    <Star className="w-4 h-4 text-yellow-500 mr-2" />
                    QS 排名 #{university.qsRanking2025 || university.ranking}
                  </div>
                  <button
                    onClick={() => window.open(university.website, '_blank')}
                    className="flex items-center bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors"
                  >
                    <ExternalLink className="w-4 h-4 mr-2" />
                    访问官网
                  </button>
                </div>
              </div>
              
              <div className="flex flex-wrap gap-3">
                <span className={`px-3 py-1 text-sm rounded-full ${
                  university.type === 'private' 
                    ? 'bg-purple-100 text-purple-700' 
                    : 'bg-green-100 text-green-700'
                }`}>
                  {university.type === 'private' ? '私立大学' : '公立大学'}
                </span>
                <span className="px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded-full">
                  {university.region}
                </span>
                <span className="px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded-full">
                  建校于 {university.founded}年
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Description */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                <BookOpen className="w-5 h-5 mr-2" />
                学校简介
              </h2>
              <p className="text-gray-700 leading-relaxed">
                {university.description}
              </p>
            </div>

            {/* Key Statistics */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                <TrendingUp className="w-5 h-5 mr-2" />
                关键数据
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div className="text-center">
                  <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Award className="w-8 h-8 text-blue-600" />
                  </div>
                  <div className="text-2xl font-bold text-gray-900">#{university.ranking}</div>
                  <div className="text-sm text-gray-500">世界排名</div>
                </div>
                <div className="text-center">
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <GraduationCap className="w-8 h-8 text-green-600" />
                  </div>
                  <div className="text-2xl font-bold text-gray-900">{university.majors}</div>
                  <div className="text-sm text-gray-500">专业数量</div>
                </div>
                <div className="text-center">
                  <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Users className="w-8 h-8 text-purple-600" />
                  </div>
                  <div className="text-2xl font-bold text-gray-900">{university.students.toLocaleString()}</div>
                  <div className="text-sm text-gray-500">在校学生</div>
                </div>
                <div className="text-center">
                  <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <TrendingUp className="w-8 h-8 text-orange-600" />
                  </div>
                  <div className="text-2xl font-bold text-gray-900">{university.acceptanceRate}%</div>
                  <div className="text-sm text-gray-500">录取率</div>
                </div>
              </div>
            </div>

            {/* Academic Information */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-6">学术信息</h2>
              <div className="space-y-4">
                <div className="flex justify-between items-center py-3 border-b border-gray-100">
                  <span className="text-gray-600">学费（年）</span>
                  <span className="font-semibold text-gray-900">{university.tuition}</span>
                </div>
                <div className="flex justify-between items-center py-3 border-b border-gray-100">
                  <span className="text-gray-600">录取率</span>
                  <span className="font-semibold text-gray-900">{university.acceptanceRate}%</span>
                </div>
                <div className="flex justify-between items-center py-3 border-b border-gray-100">
                  <span className="text-gray-600">专业数量</span>
                  <span className="font-semibold text-gray-900">{university.majors}个</span>
                </div>
                <div className="flex justify-between items-center py-3">
                  <span className="text-gray-600">在校学生</span>
                  <span className="font-semibold text-gray-900">{university.students.toLocaleString()}人</span>
                </div>
              </div>
            </div>

            {/* Majors Section */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-semibold text-gray-900">开设专业</h2>
                <div className="flex space-x-4">
                  <select
                    value={selectedDegree}
                    onChange={(e) => setSelectedDegree(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  >
                    <option value="all">全部学位</option>
                    <option value="bachelor">本科</option>
                    <option value="master">硕士</option>
                    <option value="phd">博士</option>
                  </select>
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  >
                    <option value="all">全部分类</option>
                    <option value="工程技术">工程技术</option>
                    <option value="商科">商科</option>
                    <option value="理学">理学</option>
                    <option value="社会科学">社会科学</option>
                    <option value="医学健康">医学健康</option>
                    <option value="艺术设计">艺术设计</option>
                    <option value="教育">教育</option>
                    <option value="法学">法学</option>
                  </select>
                </div>
              </div>

              {majorsLoading ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {majors.map((major) => (
                      <div key={major.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <h3 className="font-semibold text-gray-900 mb-1">{major.name}</h3>
                            <p className="text-sm text-gray-500">{major.nameEn}</p>
                          </div>
                          <span className="px-2 py-1 bg-primary-100 text-primary-800 text-xs rounded-full">
                            {major.degree === 'master' ? '硕士' : major.degree === 'bachelor' ? '本科' : '博士'}
                          </span>
                        </div>
                        
                        <p className="text-sm text-gray-600 mb-3 line-clamp-2">{major.description}</p>
                        
                        <div className="flex items-center justify-between text-xs text-gray-500">
                          <div className="flex items-center">
                            <Clock className="w-3 h-3 mr-1" />
                            {major.duration}
                          </div>
                          <div className="flex items-center">
                            <DollarSign className="w-3 h-3 mr-1" />
                            {major.tuition}
                          </div>
                        </div>
                        
                        <div className="mt-3 pt-3 border-t border-gray-100">
                          <div className="flex justify-between items-center">
                            <span className="text-xs text-gray-500">就业率: {major.employmentRate}%</span>
                            <button
                              onClick={() => navigate(`/majors/${major.id}`)}
                              className="text-primary-600 hover:text-primary-700 text-sm font-medium"
                            >
                              查看详情
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {majorsPagination.totalPages > 1 && (
                    <div className="flex justify-center mt-6">
                      <div className="flex space-x-2">
                        {Array.from({ length: majorsPagination.totalPages }, (_, i) => i + 1).map((page) => (
                          <button
                            key={page}
                            onClick={() => setMajorsPagination(prev => ({ ...prev, page }))}
                            className={`px-3 py-2 rounded-lg text-sm ${
                              page === majorsPagination.page
                                ? 'bg-primary-600 text-white'
                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                            }`}
                          >
                            {page}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {majors.length === 0 && (
                    <div className="text-center py-8">
                      <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                      <p className="text-gray-500">暂无符合条件的专业</p>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quick Info */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">基本信息</h3>
              <div className="space-y-3">
                <div className="flex items-center">
                  <Building className="w-4 h-4 text-gray-400 mr-3" />
                  <span className="text-sm text-gray-600">
                    {university.type === 'private' ? '私立大学' : '公立大学'}
                  </span>
                </div>
                <div className="flex items-center">
                  <Calendar className="w-4 h-4 text-gray-400 mr-3" />
                  <span className="text-sm text-gray-600">建校于 {university.founded}年</span>
                </div>
                <div className="flex items-center">
                  <MapPin className="w-4 h-4 text-gray-400 mr-3" />
                  <span className="text-sm text-gray-600">
                    {university.city}, {university.country}
                  </span>
                </div>
                <div className="flex items-center">
                  <Globe className="w-4 h-4 text-gray-400 mr-3" />
                  <span className="text-sm text-gray-600">{university.region}</span>
                </div>
              </div>
            </div>

            {/* Rankings */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">排名信息</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">QS 世界大学排名 2025</span>
                  <span className="font-semibold text-primary-600">
                    #{university.qsRanking2025 || university.ranking}
                  </span>
                </div>
              </div>
            </div>

            {/* Contact */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">联系方式</h3>
              <button
                onClick={() => window.open(university.website, '_blank')}
                className="w-full flex items-center justify-center bg-primary-600 text-white py-2 px-4 rounded-lg hover:bg-primary-700 transition-colors"
              >
                <ExternalLink className="w-4 h-4 mr-2" />
                访问官方网站
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UniversityDetail;