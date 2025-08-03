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

const MajorDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [major, setMajor] = useState<Major | null>(null);
  const [university, setUniversity] = useState<University | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchMajorDetail = async () => {
      if (!id) return;
      
      try {
        setLoading(true);
        const response = await majorsAPI.getById(id);
        
        if (response.data.success && response.data.data) {
          const majorData = response.data.data;
          setMajor(majorData);
          
          // Fetch university info
          const uniResponse = await universitiesAPI.getById(majorData.universityId);
          if (uniResponse.data.success && uniResponse.data.data) {
            setUniversity(uniResponse.data.data);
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
          <p className="text-gray-600 mb-6">{error}</p>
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

  const getDegreeLabel = (degree: string) => {
    switch (degree) {
      case 'bachelor': return '本科';
      case 'master': return '硕士';
      case 'phd': return '博士';
      default: return degree;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            返回
          </button>
          
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center mb-2">
                <span className="px-3 py-1 bg-primary-100 text-primary-800 text-sm rounded-full mr-3">
                  {getDegreeLabel(major.degree)}
                </span>
                <span className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full">
                  {major.category}
                </span>
              </div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">{major.name}</h1>
              <p className="text-lg text-gray-600 mb-4">{major.nameEn}</p>
              
              {university && (
                <div className="flex items-center">
                  <img 
                    src={university.logo} 
                    alt={university.name}
                    className="w-8 h-8 rounded-full mr-3"
                  />
                  <div>
                    <button
                      onClick={() => navigate(`/universities/${university.id}`)}
                      className="text-primary-600 hover:text-primary-700 font-medium"
                    >
                      {university.name}
                    </button>
                    <div className="flex items-center text-sm text-gray-500">
                      <MapPin className="w-3 h-3 mr-1" />
                      {university.city}, {university.country}
                      <span className="mx-2">•</span>
                      排名 #{university.ranking}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Overview */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">专业概述</h2>
              <p className="text-gray-700 leading-relaxed">{major.description}</p>
            </div>

            {/* Key Stats */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-6">关键数据</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div className="text-center">
                  <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Clock className="w-8 h-8 text-blue-600" />
                  </div>
                  <div className="text-2xl font-bold text-gray-900">{major.duration}</div>
                  <div className="text-sm text-gray-500">学制</div>
                </div>
                <div className="text-center">
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <DollarSign className="w-8 h-8 text-green-600" />
                  </div>
                  <div className="text-2xl font-bold text-gray-900">{major.tuition}</div>
                  <div className="text-sm text-gray-500">学费/年</div>
                </div>
                <div className="text-center">
                  <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <TrendingUp className="w-8 h-8 text-purple-600" />
                  </div>
                  <div className="text-2xl font-bold text-gray-900">{major.employmentRate}%</div>
                  <div className="text-sm text-gray-500">就业率</div>
                </div>
                <div className="text-center">
                  <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Users className="w-8 h-8 text-orange-600" />
                  </div>
                  <div className="text-2xl font-bold text-gray-900">{major.averageSalary}</div>
                  <div className="text-sm text-gray-500">平均薪资</div>
                </div>
              </div>
            </div>

            {/* Requirements */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">申请要求</h2>
              <div className="space-y-3">
                {major.requirements.map((requirement, index) => (
                  <div key={index} className="flex items-center">
                    <CheckCircle className="w-5 h-5 text-green-500 mr-3 flex-shrink-0" />
                    <span className="text-gray-700">{requirement}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Prerequisites */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">先修课程</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {major.prerequisites.map((prerequisite, index) => (
                  <div key={index} className="flex items-center p-3 bg-gray-50 rounded-lg">
                    <BookOpen className="w-4 h-4 text-gray-500 mr-3" />
                    <span className="text-gray-700">{prerequisite}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quick Info */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">申请信息</h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="text-gray-600">申请截止日期</span>
                  <span className="font-semibold text-gray-900">{major.applicationDeadline}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="text-gray-600">开学时间</span>
                  <span className="font-semibold text-gray-900">{major.startDate}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="text-gray-600">授课语言</span>
                  <span className="font-semibold text-gray-900">{major.language}</span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-gray-600">学位类型</span>
                  <span className="font-semibold text-gray-900">{getDegreeLabel(major.degree)}</span>
                </div>
              </div>
            </div>

            {/* University Info */}
            {university && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">所属院校</h3>
                <div className="flex items-center mb-4">
                  <img 
                    src={university.logo} 
                    alt={university.name}
                    className="w-12 h-12 rounded-full mr-4"
                  />
                  <div>
                    <h4 className="font-semibold text-gray-900">{university.name}</h4>
                    <p className="text-sm text-gray-500">{university.nameEn}</p>
                  </div>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center">
                    <MapPin className="w-4 h-4 text-gray-400 mr-2" />
                    <span className="text-gray-600">{university.city}, {university.country}</span>
                  </div>
                  <div className="flex items-center">
                    <Building className="w-4 h-4 text-gray-400 mr-2" />
                    <span className="text-gray-600">世界排名 #{university.ranking}</span>
                  </div>
                </div>
                <button
                  onClick={() => navigate(`/universities/${university.id}`)}
                  className="w-full mt-4 bg-primary-600 text-white py-2 px-4 rounded-lg hover:bg-primary-700 transition-colors"
                >
                  查看院校详情
                </button>
              </div>
            )}

            {/* Action Buttons */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">相关操作</h3>
              <div className="space-y-3">
                <button className="w-full bg-primary-600 text-white py-2 px-4 rounded-lg hover:bg-primary-700 transition-colors">
                  申请咨询
                </button>
                <button className="w-full border border-gray-300 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-50 transition-colors">
                  收藏专业
                </button>
                <button 
                  onClick={() => navigate('/majors')}
                  className="w-full border border-gray-300 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  浏览更多专业
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MajorDetail;