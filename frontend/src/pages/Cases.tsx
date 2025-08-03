import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Filter, User, GraduationCap, Award, TrendingUp, ChevronDown, ChevronUp, Star, MapPin, Calendar, BookOpen, Eye } from 'lucide-react';
import { casesAPI } from '../services/api';
import { ApplicationCase } from '../types';

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const Cases: React.FC = () => {
  const [cases, setCases] = useState<ApplicationCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    result: 'all',
    year: 'all',
    degree: 'all',
    country: 'all',
    background: 'all',
    difficulty: 'all'
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [expandedCase, setExpandedCase] = useState<string | null>(null);
  const [filterOptions, setFilterOptions] = useState<any>(null);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 0
  });

  // Load filter options
  const loadFilterOptions = async () => {
    try {
      const response = await casesAPI.getFilters();
      if (response.data.success) {
        setFilterOptions(response.data.data);
      }
    } catch (error) {
      console.error('获取筛选选项失败:', error);
    }
  };

  const fetchCases = async () => {
    try {
      setLoading(true);
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        ...filters,
        search: searchTerm || undefined
      };

      const response = await casesAPI.getAll(params);
      if (response.data.success) {
        setCases(response.data.data);
        setPagination(response.data.pagination);
      }
    } catch (error) {
      console.error('获取案例数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFilterOptions();
  }, []);

  useEffect(() => {
    fetchCases();
  }, [pagination.page, filters, searchTerm]);

  const handlePageChange = (newPage: number) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };

  const getResultBadge = (result: string) => {
    const styles = {
      accepted: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800',
      waitlisted: 'bg-yellow-100 text-yellow-800'
    };
    const labels = {
      accepted: '录取',
      rejected: '拒绝',
      waitlisted: '候补'
    };
    return {
      style: styles[result as keyof typeof styles] || 'bg-gray-100 text-gray-800',
      label: labels[result as keyof typeof labels] || result
    };
  };

  const getDegreeLabel = (degree: string) => {
    const labels = {
      bachelor: '本科',
      master: '硕士',
      phd: '博士'
    };
    return labels[degree as keyof typeof labels] || degree;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">申请案例</h1>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              真实的申请经验分享，为你的留学之路提供参考和启发
            </p>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Search Bar */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="搜索学生姓名、学校、专业或标签..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-medium text-gray-900">筛选条件</h3>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 text-blue-600 hover:text-blue-700"
            >
              <Filter className="w-5 h-5" />
              {showFilters ? '收起筛选' : '展开筛选'}
              {showFilters ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>

          {showFilters && filterOptions && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">申请结果</label>
                <select
                  value={filters.result}
                  onChange={(e) => setFilters(prev => ({ ...prev, result: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {filterOptions.results.map((option: any) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">申请年份</label>
                <select
                  value={filters.year}
                  onChange={(e) => setFilters(prev => ({ ...prev, year: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {filterOptions.years.map((option: any) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">学位类型</label>
                <select
                  value={filters.degree}
                  onChange={(e) => setFilters(prev => ({ ...prev, degree: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {filterOptions.degrees.map((option: any) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">留学国家</label>
                <select
                  value={filters.country}
                  onChange={(e) => setFilters(prev => ({ ...prev, country: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {filterOptions.countries.map((option: any) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">院校背景</label>
                <select
                  value={filters.background}
                  onChange={(e) => setFilters(prev => ({ ...prev, background: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {filterOptions.backgrounds.map((option: any) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">申请难度</label>
                <select
                  value={filters.difficulty}
                  onChange={(e) => setFilters(prev => ({ ...prev, difficulty: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {filterOptions.difficulties.map((option: any) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Results Summary */}
        <div className="flex justify-between items-center mb-6">
          <p className="text-gray-600">
            共找到 <span className="font-semibold text-gray-900">{pagination.total}</span> 个申请案例
          </p>
        </div>

        {/* Case Cards */}
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[...Array(4)].map((_, index) => (
              <div key={index} className="bg-white rounded-lg shadow-sm p-6 animate-pulse">
                <div className="flex items-center justify-between mb-4">
                  <div className="h-6 bg-gray-200 rounded w-32"></div>
                  <div className="h-6 bg-gray-200 rounded w-16"></div>
                </div>
                <div className="space-y-3">
                  <div className="h-4 bg-gray-200 rounded"></div>
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        ) : cases.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {cases.map((caseItem) => {
              const resultBadge = getResultBadge(caseItem.result);
              const isExpanded = expandedCase === caseItem.id;
              
              return (
                <div key={caseItem.id} className="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow">
                  <div className="p-6">
                    {/* Header */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <User className="w-5 h-5 text-gray-400" />
                          <span className="font-semibold text-gray-900">{caseItem.studentName}</span>
                          <span className="text-gray-500">·</span>
                          <span className="text-gray-600">{caseItem.studentBackground}</span>
                          <span className="text-gray-500">·</span>
                          <span className="text-gray-600">{caseItem.year}年</span>
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-1">
                          {`${caseItem.university} - ${caseItem.major}`}
                        </h3>
                        <div className="flex items-center gap-4 text-sm text-gray-500">
                          <div className="flex items-center gap-1">
                            <MapPin className="w-4 h-4" />
                            <span>{caseItem.country}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <BookOpen className="w-4 h-4" />
                            <span>{getDegreeLabel(caseItem.degree)}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            <span>{caseItem.applicationSeason}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${resultBadge.style}`}>
                          {resultBadge.label}
                        </span>
                        <span className="text-xs text-gray-500">成功率: {caseItem.successRate}</span>
                      </div>
                    </div>

                    {/* Stats */}
                    <div className="grid grid-cols-4 gap-4 mb-4 p-4 bg-gray-50 rounded-lg">
                      <div className="text-center">
                        <div className="text-lg font-semibold text-gray-900">{caseItem.gpa}</div>
                        <div className="text-xs text-gray-500">GPA</div>
                      </div>
                      <div className="text-center">
                        <div className="text-lg font-semibold text-gray-900">
                          {caseItem.toefl || caseItem.ielts || '-'}
                        </div>
                        <div className="text-xs text-gray-500">
                          {caseItem.toefl ? 'TOEFL' : caseItem.ielts ? 'IELTS' : 'N/A'}
                        </div>
                      </div>
                      <div className="text-center">
                        <div className="text-lg font-semibold text-gray-900">
                          {caseItem.gre || caseItem.gmat || '-'}
                        </div>
                        <div className="text-xs text-gray-500">
                          {caseItem.gre ? 'GRE' : caseItem.gmat ? 'GMAT' : 'N/A'}
                        </div>
                      </div>
                      <div className="text-center">
                        <div className="text-lg font-semibold text-gray-900">
                          {caseItem.publications.length}
                        </div>
                        <div className="text-xs text-gray-500">论文</div>
                      </div>
                    </div>

                    {/* Tags */}
                    <div className="mb-4">
                      <div className="flex flex-wrap gap-1">
                        {caseItem.tags.map((tag, index) => (
                          <span key={index} className="inline-block bg-gray-100 text-gray-700 px-2 py-1 rounded text-xs">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Background */}
                    <div className="space-y-3 mb-4">
                      <div className="flex items-start gap-2">
                        <Award className="w-4 h-4 text-gray-400 mt-0.5" />
                        <div className="flex-1">
                          <span className="text-sm font-medium text-gray-700">工作经验：</span>
                          <span className="text-sm text-gray-600">{caseItem.workExperience}</span>
                        </div>
                      </div>
                      
                      {caseItem.internships.length > 0 && (
                        <div className="flex items-start gap-2">
                          <TrendingUp className="w-4 h-4 text-gray-400 mt-0.5" />
                          <div className="flex-1">
                            <span className="text-sm font-medium text-gray-700">实习经历：</span>
                            <div className="mt-1">
                              {caseItem.internships.map((internship, index) => (
                                <span key={index} className="inline-block bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs mr-1 mb-1">
                                  {internship}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      {caseItem.competitions.length > 0 && (
                        <div className="flex items-start gap-2">
                          <Star className="w-4 h-4 text-gray-400 mt-0.5" />
                          <div className="flex-1">
                            <span className="text-sm font-medium text-gray-700">竞赛获奖：</span>
                            <div className="mt-1">
                              {caseItem.competitions.map((competition, index) => (
                                <span key={index} className="inline-block bg-yellow-100 text-yellow-700 px-2 py-1 rounded text-xs mr-1 mb-1">
                                  {competition}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      {caseItem.researchExperience.length > 0 && (
                        <div className="flex items-start gap-2">
                          <GraduationCap className="w-4 h-4 text-gray-400 mt-0.5" />
                          <div className="flex-1">
                            <span className="text-sm font-medium text-gray-700">研究经历：</span>
                            <div className="mt-1">
                              {caseItem.researchExperience.map((research, index) => (
                                <span key={index} className="inline-block bg-green-100 text-green-700 px-2 py-1 rounded text-xs mr-1 mb-1">
                                  {research}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Story and Tips */}
                    {isExpanded && (
                      <div className="space-y-6 pt-4 border-t">
                        <div>
                          <h4 className="text-sm font-medium text-gray-900 mb-2">申请经历</h4>
                          <p className="text-sm text-gray-600 leading-relaxed">{caseItem.story}</p>
                        </div>
                        
                        <div>
                          <h4 className="text-sm font-medium text-gray-900 mb-2">申请时间线</h4>
                          <div className="space-y-2">
                            {caseItem.timeline.map((item, index) => (
                              <div key={index} className="flex items-start gap-3">
                                <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                                <div className="flex-1">
                                  <div className="text-xs text-gray-500">{item.date}</div>
                                  <div className="text-sm text-gray-700">{item.event}</div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div>
                          <h4 className="text-sm font-medium text-gray-900 mb-2">申请建议</h4>
                          <p className="text-sm text-gray-600 leading-relaxed">{caseItem.tips}</p>
                        </div>

                        <div>
                          <h4 className="text-sm font-medium text-gray-900 mb-2">顾问点评</h4>
                          <div className="bg-blue-50 p-3 rounded-lg">
                            <div className="flex items-center gap-2 mb-2">
                              <User className="w-4 h-4 text-blue-600" />
                              <span className="text-sm font-medium text-blue-900">{caseItem.advisor}</span>
                            </div>
                            <p className="text-sm text-blue-800 leading-relaxed">{caseItem.advisorComment}</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="mt-4 pt-4 border-t flex gap-3">
                      <button
                        onClick={() => setExpandedCase(isExpanded ? null : caseItem.id)}
                        className="flex-1 flex items-center justify-center gap-2 text-blue-600 hover:text-blue-700 transition-colors"
                      >
                        {isExpanded ? '收起详情' : '查看详情'}
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                      <Link
                        to={`/cases/${caseItem.id}`}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                        完整案例
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12">
            <GraduationCap className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">暂无申请案例</h3>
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
    </div>
  );
};

export default Cases;