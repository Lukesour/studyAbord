import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { 
  Search, 
  Filter, 
  BookOpen, 
  Clock, 
  DollarSign, 
  GraduationCap, 
  ChevronDown, 
  ChevronUp,
  MapPin,
  TrendingUp,
  Building
} from 'lucide-react';
import { majorsAPI, universitiesAPI } from '../services/api';

interface Major {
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

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const Majors: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  
  const [majors, setMajors] = useState<Major[]>([]);
  const [universities, setUniversities] = useState<University[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  
  // Filters
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [selectedDegree, setSelectedDegree] = useState(searchParams.get('degree') || 'all');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'all');
  const [selectedUniversity, setSelectedUniversity] = useState(searchParams.get('university') || 'all');
  const [showFilters, setShowFilters] = useState(false);
  
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 0
  });

  const degreeOptions = [
    { value: 'all', label: '全部学位' },
    { value: 'bachelor', label: '本科' },
    { value: 'master', label: '硕士' },
    { value: 'phd', label: '博士' }
  ];

  // Fetch majors data
  const fetchMajors = async (isLoadMore = false) => {
    try {
      if (isLoadMore) {
        setLoadingMore(true);
      } else {
        setLoading(true);
        setMajors([]);
      }
      
      const response = await majorsAPI.getAll({
        page: pagination.page,
        limit: pagination.limit,
        search: searchTerm || undefined,
        degree: selectedDegree !== 'all' ? selectedDegree : undefined,
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        universityId: selectedUniversity !== 'all' ? selectedUniversity : undefined
      });

      if (response.data.success && response.data.data) {
        if (isLoadMore) {
          setMajors(prev => [...prev, ...response.data.data]);
        } else {
          setMajors(response.data.data);
        }
        if (response.data.pagination) {
          setPagination(response.data.pagination);
        }
      }
    } catch (error) {
      console.error('获取专业数据失败:', error);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  // Fetch universities for filter
  const fetchUniversities = async () => {
    try {
      const response = await universitiesAPI.getAll({ limit: 100 });
      if (response.data.success && response.data.data) {
        setUniversities(response.data.data);
      }
    } catch (error) {
      console.error('获取大学数据失败:', error);
    }
  };

  // Fetch categories for filter
  const fetchCategories = async () => {
    try {
      const response = await majorsAPI.getCategories();
      if (response.data.success && response.data.data) {
        setCategories(response.data.data);
      }
    } catch (error) {
      console.error('获取专业分类失败:', error);
    }
  };

  useEffect(() => {
    fetchMajors();
  }, [pagination.page, selectedDegree, selectedCategory, selectedUniversity]);

  useEffect(() => {
    fetchUniversities();
    fetchCategories();
  }, []);

  // Update URL params when filters change
  useEffect(() => {
    const params = new URLSearchParams();
    if (searchTerm) params.set('search', searchTerm);
    if (selectedDegree !== 'all') params.set('degree', selectedDegree);
    if (selectedCategory !== 'all') params.set('category', selectedCategory);
    if (selectedUniversity !== 'all') params.set('university', selectedUniversity);
    
    setSearchParams(params);
  }, [searchTerm, selectedDegree, selectedCategory, selectedUniversity, setSearchParams]);

  const handleSearch = () => {
    setPagination(prev => ({ ...prev, page: 1 }));
    fetchMajors();
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const handleLoadMore = () => {
    setPagination(prev => ({ ...prev, page: prev.page + 1 }));
  };

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedDegree('all');
    setSelectedCategory('all');
    setSelectedUniversity('all');
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const getDegreeLabel = (degree: string) => {
    const option = degreeOptions.find(opt => opt.value === degree);
    return option ? option.label : degree;
  };

  const getUniversityName = (universityId: string) => {
    const university = universities.find(uni => uni.id === universityId);
    return university ? university.name : '';
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">专业库</h1>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              探索全球顶尖院校的热门专业，找到最适合你的学术方向
            </p>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {/* Search Bar */}
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="搜索专业名称..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyPress={handleKeyPress}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
            <button
              onClick={handleSearch}
              className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
            >
              搜索
            </button>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <Filter className="w-5 h-5 mr-2" />
              筛选
              {showFilters ? <ChevronUp className="w-4 h-4 ml-2" /> : <ChevronDown className="w-4 h-4 ml-2" />}
            </button>
          </div>

          {/* Filters */}
          {showFilters && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">学位类型</label>
                <select
                  value={selectedDegree}
                  onChange={(e) => setSelectedDegree(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                >
                  {degreeOptions.map(option => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">专业分类</label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                >
                  <option value="all">全部分类</option>
                  {categories.map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">院校</label>
                <select
                  value={selectedUniversity}
                  onChange={(e) => setSelectedUniversity(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                >
                  <option value="all">全部院校</option>
                  {universities.map(university => (
                    <option key={university.id} value={university.id}>{university.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-end">
                <button
                  onClick={resetFilters}
                  className="w-full px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  重置筛选
                </button>
              </div>
            </div>
          )}

          {/* Active Filters */}
          <div className="flex flex-wrap gap-2 mt-4">
            {searchTerm && (
              <span className="px-3 py-1 bg-primary-100 text-primary-800 text-sm rounded-full">
                搜索: {searchTerm}
              </span>
            )}
            {selectedDegree !== 'all' && (
              <span className="px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full">
                {getDegreeLabel(selectedDegree)}
              </span>
            )}
            {selectedCategory !== 'all' && (
              <span className="px-3 py-1 bg-green-100 text-green-800 text-sm rounded-full">
                {selectedCategory}
              </span>
            )}
            {selectedUniversity !== 'all' && (
              <span className="px-3 py-1 bg-purple-100 text-purple-800 text-sm rounded-full">
                {getUniversityName(selectedUniversity)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
          </div>
        ) : (
          <>
            {/* Results Header */}
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900">
                找到 {pagination.total} 个专业
              </h2>
            </div>

            {/* Majors Grid */}
            {majors.length > 0 ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {majors.map((major) => (
                    <div key={major.id} className="bg-white rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
                      <div className="p-6">
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex-1">
                            <h3 className="font-semibold text-gray-900 mb-1">{major.name}</h3>
                            <p className="text-sm text-gray-500">{major.nameEn}</p>
                          </div>
                          <span className="px-2 py-1 bg-primary-100 text-primary-800 text-xs rounded-full ml-2">
                            {getDegreeLabel(major.degree)}
                          </span>
                        </div>

                        <div className="flex items-center text-sm text-gray-600 mb-3">
                          <Building className="w-4 h-4 mr-1" />
                          <span className="truncate">{getUniversityName(major.universityId)}</span>
                        </div>

                        <p className="text-sm text-gray-600 mb-4 line-clamp-2">{major.description}</p>

                        <div className="space-y-2 mb-4">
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
                          <div className="flex items-center justify-between text-xs text-gray-500">
                            <span className="px-2 py-1 bg-gray-100 rounded-full">{major.category}</span>
                            <div className="flex items-center">
                              <TrendingUp className="w-3 h-3 mr-1" />
                              就业率 {major.employmentRate}%
                            </div>
                          </div>
                        </div>

                        <div className="flex space-x-2">
                          <button
                            onClick={() => navigate(`/majors/${major.id}`)}
                            className="flex-1 bg-primary-600 text-white py-2 px-4 rounded-lg hover:bg-primary-700 transition-colors text-sm"
                          >
                            查看详情
                          </button>
                          <button
                            onClick={() => navigate(`/universities/${major.universityId}`)}
                            className="flex-1 border border-gray-300 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-50 transition-colors text-sm"
                          >
                            查看院校
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Load More */}
                {pagination.page < pagination.totalPages && (
                  <div className="text-center mt-8">
                    <button
                      onClick={handleLoadMore}
                      disabled={loadingMore}
                      className="px-6 py-3 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
                    >
                      {loadingMore ? '加载中...' : '加载更多'}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-12">
                <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">暂无专业</h3>
                <p className="text-gray-500">请尝试调整搜索条件或筛选器</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Majors;