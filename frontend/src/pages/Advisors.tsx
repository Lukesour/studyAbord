import React, { useState, useEffect } from 'react';
import { Search, Filter, Star, Award, Users, Globe, MessageCircle, Calendar, ChevronDown, ChevronUp } from 'lucide-react';

interface Advisor {
  id: string;
  name: string;
  avatar: string;
  title: string;
  experience: number;
  specialties: string[];
  education: string[];
  successCases: number;
  rating: number;
  introduction: string;
  achievements: string[];
  languages: string[];
  consultationFee: number;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const Advisors: React.FC = () => {
  const [advisors, setAdvisors] = useState<Advisor[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSpecialty, setSelectedSpecialty] = useState('all');
  const [showFilters, setShowFilters] = useState(false);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 0
  });

  const specialtyOptions = [
    { value: 'all', label: '全部专长' },
    { value: '美国留学', label: '美国留学' },
    { value: '英国留学', label: '英国留学' },
    { value: '加拿大留学', label: '加拿大留学' },
    { value: '澳洲留学', label: '澳洲留学' },
    { value: '欧洲留学', label: '欧洲留学' },
    { value: '商科', label: '商科' },
    { value: '理工科', label: '理工科' },
    { value: '文书写作', label: '文书写作' }
  ];

  const fetchAdvisors = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
        specialty: selectedSpecialty === 'all' ? '' : selectedSpecialty
      });

      const response = await fetch(`http://localhost:3001/api/advisors?${params}`);
      const data = await response.json();

      if (data.success) {
        setAdvisors(data.data);
        setPagination(data.pagination);
      }
    } catch (error) {
      console.error('获取顾问数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdvisors();
  }, [pagination.page, selectedSpecialty]);

  const handlePageChange = (newPage: number) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };

  const renderStars = (rating: number) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;

    for (let i = 0; i < fullStars; i++) {
      stars.push(<Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />);
    }

    if (hasHalfStar) {
      stars.push(<Star key="half" className="w-4 h-4 fill-yellow-400 text-yellow-400 opacity-50" />);
    }

    const remainingStars = 5 - Math.ceil(rating);
    for (let i = 0; i < remainingStars; i++) {
      stars.push(<Star key={`empty-${i}`} className="w-4 h-4 text-gray-300" />);
    }

    return stars;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">顾问团队</h1>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              专业的留学顾问团队，为你提供个性化的留学规划和申请指导
            </p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-sm p-6 text-center">
            <Users className="w-8 h-8 text-blue-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-gray-900">50+</div>
            <div className="text-sm text-gray-600">专业顾问</div>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-6 text-center">
            <Award className="w-8 h-8 text-yellow-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-gray-900">1500+</div>
            <div className="text-sm text-gray-600">成功案例</div>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-6 text-center">
            <Star className="w-8 h-8 text-green-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-gray-900">4.8</div>
            <div className="text-sm text-gray-600">平均评分</div>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-6 text-center">
            <Globe className="w-8 h-8 text-purple-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-gray-900">95%</div>
            <div className="text-sm text-gray-600">录取成功率</div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-medium text-gray-900">筛选顾问</h3>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 text-blue-600 hover:text-blue-700"
            >
              <Filter className="w-5 h-5" />
              {showFilters ? '收起筛选' : '展开筛选'}
              {showFilters ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>

          {showFilters && (
            <div className="border-t pt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">专业领域</label>
                  <select
                    value={selectedSpecialty}
                    onChange={(e) => setSelectedSpecialty(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {specialtyOptions.map(option => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Results Summary */}
        <div className="flex justify-between items-center mb-6">
          <p className="text-gray-600">
            共找到 <span className="font-semibold text-gray-900">{pagination.total}</span> 位顾问
          </p>
        </div>

        {/* Advisor Cards */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, index) => (
              <div key={index} className="bg-white rounded-lg shadow-sm p-6 animate-pulse">
                <div className="flex items-center mb-4">
                  <div className="w-16 h-16 bg-gray-200 rounded-full mr-4"></div>
                  <div className="flex-1">
                    <div className="h-5 bg-gray-200 rounded mb-2"></div>
                    <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="h-4 bg-gray-200 rounded"></div>
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        ) : advisors.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {advisors.map((advisor) => (
              <div key={advisor.id} className="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow p-6">
                {/* Header */}
                <div className="flex items-center mb-4">
                  <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold text-lg mr-4">
                    {advisor.name.charAt(0)}
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900">{advisor.name}</h3>
                    <p className="text-sm text-gray-600">{advisor.title}</p>
                    <div className="flex items-center gap-1 mt-1">
                      {renderStars(advisor.rating)}
                      <span className="text-sm text-gray-500 ml-1">({advisor.rating})</span>
                    </div>
                  </div>
                </div>

                {/* Experience and Cases */}
                <div className="grid grid-cols-2 gap-4 mb-4 p-3 bg-gray-50 rounded-lg">
                  <div className="text-center">
                    <div className="text-lg font-semibold text-gray-900">{advisor.experience}年</div>
                    <div className="text-xs text-gray-500">从业经验</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-semibold text-gray-900">{advisor.successCases}</div>
                    <div className="text-xs text-gray-500">成功案例</div>
                  </div>
                </div>

                {/* Specialties */}
                <div className="mb-4">
                  <h4 className="text-sm font-medium text-gray-700 mb-2">专业领域</h4>
                  <div className="flex flex-wrap gap-1">
                    {advisor.specialties.map((specialty, index) => (
                      <span key={index} className="inline-block bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs">
                        {specialty}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Education */}
                <div className="mb-4">
                  <h4 className="text-sm font-medium text-gray-700 mb-2">教育背景</h4>
                  <div className="space-y-1">
                    {advisor.education.map((edu, index) => (
                      <div key={index} className="text-sm text-gray-600">{edu}</div>
                    ))}
                  </div>
                </div>

                {/* Introduction */}
                <div className="mb-4">
                  <p className="text-sm text-gray-600 line-clamp-3">{advisor.introduction}</p>
                </div>

                {/* Languages */}
                <div className="mb-4">
                  <h4 className="text-sm font-medium text-gray-700 mb-2">服务语言</h4>
                  <div className="flex flex-wrap gap-1">
                    {advisor.languages.map((language, index) => (
                      <span key={index} className="inline-flex items-center px-2 py-1 rounded text-xs bg-gray-100 text-gray-600">
                        <Globe className="w-3 h-3 mr-1" />
                        {language}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Consultation Fee */}
                <div className="flex items-center justify-between mb-4 p-3 bg-green-50 rounded-lg">
                  <span className="text-sm text-gray-600">咨询费用</span>
                  <span className="text-lg font-semibold text-green-600">¥{advisor.consultationFee}/小时</span>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2">
                  <button className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2">
                    <Calendar className="w-4 h-4" />
                    预约咨询
                  </button>
                  <button className="bg-gray-100 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-200 transition-colors">
                    <MessageCircle className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">暂无顾问信息</h3>
            <p className="text-gray-500">请尝试调整筛选条件</p>
          </div>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="mt-8 flex justify-center">
            <nav className="flex items-center space-x-2">
              <button
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={pagination.page === 1}
                className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                上一页
              </button>
              
              {[...Array(pagination.totalPages)].map((_, index) => {
                const page = index + 1;
                return (
                  <button
                    key={page}
                    onClick={() => handlePageChange(page)}
                    className={`px-3 py-2 text-sm font-medium rounded-md ${
                      page === pagination.page
                        ? 'bg-blue-600 text-white'
                        : 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    {page}
                  </button>
                );
              })}
              
              <button
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={pagination.page === pagination.totalPages}
                className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                下一页
              </button>
            </nav>
          </div>
        )}
      </div>

      {/* CTA Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-gradient-to-r from-purple-600 to-blue-600 rounded-lg shadow-lg p-8 text-center text-white">
          <h2 className="text-2xl font-bold mb-4">找到最适合你的留学顾问</h2>
          <p className="text-lg mb-6 opacity-90">
            我们的专业顾问团队将为你提供一对一的个性化服务
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button className="bg-white text-purple-600 px-6 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors">
              免费咨询
            </button>
            <button className="border-2 border-white text-white px-6 py-3 rounded-lg font-semibold hover:bg-white hover:text-purple-600 transition-colors">
              了解服务流程
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Advisors;