import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, MapPin, Star, ExternalLink } from 'lucide-react';
import { universitiesAPI } from '../services/api';

const Universities: React.FC = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCountry, setSelectedCountry] = useState('all');
  const [selectedRanking, setSelectedRanking] = useState('all');
  const [selectedType, setSelectedType] = useState('all');
  const [selectedRegion, setSelectedRegion] = useState('all');
  const [selectedContinent, setSelectedContinent] = useState('all');
  const [universities, setUniversities] = useState<any[]>([]);
  const [countries, setCountries] = useState<string[]>([]);
  const [regions, setRegions] = useState<string[]>([]);
  const [continents, setContinents] = useState<string[]>([]);
  const [types, setTypes] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 0
  });

  const rankings = ['all', 'top10', 'top25', 'top50', 'top100', 'top200', 'top500'];

  // Fetch universities data
  const fetchUniversities = useCallback(async (isLoadMore = false) => {
    try {
      if (isLoadMore) {
        setLoadingMore(true);
      } else {
        setLoading(true);
        setUniversities([]); // 清空现有数据，用于新搜索
      }
      
      const response = await universitiesAPI.getAll({
        page: pagination.page,
        limit: pagination.limit,
        search: searchTerm || undefined,
        country: selectedCountry !== 'all' ? selectedCountry : undefined,
        ranking: selectedRanking !== 'all' ? selectedRanking : undefined,
        type: selectedType !== 'all' ? selectedType : undefined,
        region: selectedRegion !== 'all' ? selectedRegion : undefined,
        continent: selectedContinent !== 'all' ? selectedContinent : undefined
      });

      if (response.data.success && response.data.data) {
        if (isLoadMore) {
          // 追加新数据到现有数据
          setUniversities(prev => [...prev, ...response.data.data]);
        } else {
          // 替换数据（用于新搜索）
          setUniversities(response.data.data);
        }
        
        if (response.data.pagination) {
          setPagination(prev => ({
            ...prev,
            total: response.data.pagination.total,
            totalPages: response.data.pagination.totalPages
          }));
        }
      }
    } catch (err: any) {
      setError(err.response?.data?.message || '获取院校信息失败');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [pagination.page, pagination.limit, searchTerm, selectedCountry, selectedRanking, selectedType, selectedRegion, selectedContinent]);

  // Fetch metadata
  const fetchMetadata = async () => {
    try {
      const [countriesRes, regionsRes, continentsRes, typesRes] = await Promise.all([
        universitiesAPI.getCountries(),
        universitiesAPI.getRegions(),
        universitiesAPI.getContinents(),
        universitiesAPI.getTypes()
      ]);

      if (countriesRes.data.success && countriesRes.data.data) {
        setCountries(['all', ...countriesRes.data.data]);
      }
      if (regionsRes.data.success && regionsRes.data.data) {
        setRegions(['all', ...regionsRes.data.data]);
      }
      if (continentsRes.data.success && continentsRes.data.data) {
        setContinents(['all', ...continentsRes.data.data]);
      }
      if (typesRes.data.success && typesRes.data.data) {
        setTypes(['all', ...typesRes.data.data]);
      }
    } catch (err) {
      console.error('Failed to fetch metadata:', err);
    }
  };

  // 重置搜索（当搜索条件改变时）
  const resetSearch = useCallback(() => {
    setPagination(prev => ({ ...prev, page: 1 }));
    setError(null);
  }, []);

  useEffect(() => {
    fetchMetadata();
  }, []);

  // 当搜索条件改变时，重置页面并重新搜索
  useEffect(() => {
    resetSearch();
  }, [searchTerm, selectedCountry, selectedRanking, selectedType, selectedRegion, selectedContinent, resetSearch]);

  useEffect(() => {
    // 只在页面为1时自动调用fetchUniversities（避免与handleLoadMore冲突）
    if (pagination.page === 1) {
      fetchUniversities();
    }
  }, [fetchUniversities, pagination.page]);



  const handleLoadMore = async () => {
    const nextPage = pagination.page + 1;
    
    try {
      setLoadingMore(true);
      
      const response = await universitiesAPI.getAll({
        page: nextPage,
        limit: pagination.limit,
        search: searchTerm || undefined,
        country: selectedCountry !== 'all' ? selectedCountry : undefined,
        ranking: selectedRanking !== 'all' ? selectedRanking : undefined,
        type: selectedType !== 'all' ? selectedType : undefined,
        region: selectedRegion !== 'all' ? selectedRegion : undefined,
        continent: selectedContinent !== 'all' ? selectedContinent : undefined
      });

      if (response.data.success && response.data.data) {
        // 追加新数据到现有数据
        setUniversities(prev => [...prev, ...response.data.data]);
        
        // 更新分页状态
        if (response.data.pagination) {
          setPagination(prev => ({
            ...prev,
            page: nextPage,
            total: response.data.pagination.total,
            totalPages: response.data.pagination.totalPages
          }));
        }
      }
    } catch (err: any) {
      setError(err.response?.data?.message || '加载更多失败');
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">院校库</h1>
          <p className="text-lg text-gray-600">
            汇聚全球顶尖院校信息，助您找到理想的留学目标
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search and Filters */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {/* Search */}
            <div className="md:col-span-2 lg:col-span-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="搜索学校名称、城市..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
              </div>
            </div>

            {/* Ranking Filter */}
            <div>
              <select
                value={selectedRanking}
                onChange={(e) => setSelectedRanking(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="all">所有排名</option>
                {rankings.slice(1).map((ranking) => (
                  <option key={ranking} value={ranking}>
                    {ranking === 'top10' ? 'Top 10' : 
                     ranking === 'top25' ? 'Top 25' : 
                     ranking === 'top50' ? 'Top 50' : 
                     ranking === 'top100' ? 'Top 100' : 
                     ranking === 'top200' ? 'Top 200' : 
                     ranking === 'top500' ? 'Top 500' : ranking}
                  </option>
                ))}
              </select>
            </div>

            {/* Country Filter */}
            <div>
              <select
                value={selectedCountry}
                onChange={(e) => setSelectedCountry(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="all">所有国家</option>
                {countries.slice(1).map((country) => (
                  <option key={country} value={country}>
                    {country}
                  </option>
                ))}
              </select>
            </div>

            {/* Region Filter */}
            <div>
              <select
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="all">所有地区</option>
                {regions.slice(1).map((region) => (
                  <option key={region} value={region}>
                    {region}
                  </option>
                ))}
              </select>
            </div>

            {/* Type Filter */}
            <div>
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="all">所有类型</option>
                {types.slice(1).map((type) => (
                  <option key={type} value={type}>
                    {type === 'private' ? '私立' : type === 'public' ? '公立' : type}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">加载中...</p>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="text-center py-12">
            <div className="text-red-500 mb-4">
              <p>{error}</p>
            </div>
            <button 
              onClick={() => fetchUniversities()}
              className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700"
            >
              重试
            </button>
          </div>
        )}

        {/* Results */}
        {!loading && !error && (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {universities.map((university) => (
              <div key={university.id} className="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow">
                <div className="p-6">
                  <div className="flex items-start space-x-4">
                    <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <span className="text-indigo-600 font-bold text-lg">
                        #{university.ranking}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900 mb-1">
                            {university.name}
                          </h3>
                          <p className="text-sm text-gray-600 mb-2">{university.nameEn}</p>
                        </div>
                        <div className="flex items-center text-sm bg-yellow-50 text-yellow-700 px-2 py-1 rounded-full">
                          <Star className="w-3 h-3 text-yellow-500 mr-1" />
                          QS #{university.qsRanking2025 || university.ranking}
                        </div>
                      </div>
                      
                      <div className="flex items-center text-sm text-gray-500 mb-3">
                        <MapPin className="w-4 h-4 mr-1" />
                        {university.country} · {university.city}
                        {university.state && ` · ${university.state}`}
                      </div>

                      <div className="flex flex-wrap gap-2 mb-3">
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          university.type === 'private' 
                            ? 'bg-purple-100 text-purple-700' 
                            : 'bg-green-100 text-green-700'
                        }`}>
                          {university.type === 'private' ? '私立' : '公立'}
                        </span>
                        <span className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded-full">
                          {university.region}
                        </span>
                        <span className="px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded-full">
                          {university.founded}年
                        </span>
                      </div>
                      
                      <p className="text-sm text-gray-700 mb-4 line-clamp-2">
                        {university.description}
                      </p>
                      
                      {/* Stats */}
                      <div className="grid grid-cols-3 gap-3 mb-4">
                        <div className="text-center bg-gray-50 rounded-lg p-2">
                          <div className="text-sm font-semibold text-gray-900">{university.majors}</div>
                          <div className="text-xs text-gray-500">专业数</div>
                        </div>
                        <div className="text-center bg-gray-50 rounded-lg p-2">
                          <div className="text-sm font-semibold text-gray-900">{university.students?.toLocaleString()}</div>
                          <div className="text-xs text-gray-500">学生数</div>
                        </div>
                        <div className="text-center bg-gray-50 rounded-lg p-2">
                          <div className="text-sm font-semibold text-gray-900">{university.acceptanceRate}%</div>
                          <div className="text-xs text-gray-500">录取率</div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-sm text-gray-600 mb-4">
                        <span>学费: {university.tuition}</span>
                      </div>

                      {/* Actions */}
                      <div className="flex space-x-3">
                        <button 
                          onClick={() => navigate(`/universities/${university.id}`)}
                          className="flex-1 bg-primary-600 text-white py-2 px-4 rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors"
                        >
                          查看详情
                        </button>
                        <button 
                          onClick={() => window.open(university.website, '_blank')}
                          className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {/* No Results */}
            {universities.length === 0 && (
              <div className="col-span-full text-center py-12">
                <div className="text-gray-400 mb-4">
                  <Search className="w-12 h-12 mx-auto" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">未找到相关院校</h3>
                <p className="text-gray-500">请尝试调整搜索条件或筛选器</p>
              </div>
            )}
          </div>
        )}

        {/* Load More */}
        {!loading && !error && universities.length > 0 && pagination.page < pagination.totalPages && (
          <div className="text-center mt-8">
            <button 
              onClick={handleLoadMore}
              disabled={loadingMore}
              className="bg-white border border-gray-300 text-gray-700 px-6 py-2 rounded-lg font-medium hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loadingMore ? (
                <div className="flex items-center space-x-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600"></div>
                  <span>加载中...</span>
                </div>
              ) : (
                `加载更多 (${pagination.total - universities.length} 个剩余)`
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Universities;