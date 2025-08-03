import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  User, 
  MapPin, 
  Calendar, 
  BookOpen, 
  Award, 
  TrendingUp, 
  Star, 
  GraduationCap,
  Clock,
  MessageCircle,
  ExternalLink,
  Share2
} from 'lucide-react';
import { casesAPI } from '../services/api';
import { ApplicationCase } from '../types';

const CaseDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [caseData, setCaseData] = useState<ApplicationCase | null>(null);
  const [similarCases, setSimilarCases] = useState<ApplicationCase[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      fetchCaseDetail(id);
      fetchSimilarCases(id);
    }
  }, [id]);

  const fetchCaseDetail = async (caseId: string) => {
    try {
      setLoading(true);
      const response = await casesAPI.getById(caseId);
      if (response.data.success && response.data.data) {
        setCaseData(response.data.data);
      }
    } catch (error) {
      console.error('获取案例详情失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSimilarCases = async (caseId: string) => {
    try {
      const response = await casesAPI.getSimilar(caseId);
      if (response.data.success) {
        setSimilarCases(response.data.data || []);
      }
    } catch (error) {
      console.error('获取相似案例失败:', error);
    }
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
      phd: '博士',
      mba: 'MBA'
    };
    return labels[degree as keyof typeof labels] || degree;
  };

  const getDifficultyLabel = (difficulty: string) => {
    const labels = {
      low: '较易申请',
      medium: '中等难度',
      high: '较难申请',
      extremely_high: '极难申请'
    };
    return labels[difficulty as keyof typeof labels] || difficulty;
  };

  const getDifficultyColor = (difficulty: string) => {
    const colors = {
      low: 'text-green-600',
      medium: 'text-yellow-600',
      high: 'text-orange-600',
      extremely_high: 'text-red-600'
    };
    return colors[difficulty as keyof typeof colors] || 'text-gray-600';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!caseData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">案例不存在</h2>
          <Link to="/cases" className="text-blue-600 hover:text-blue-700">
            返回案例列表
          </Link>
        </div>
      </div>
    );
  }

  const resultBadge = getResultBadge(caseData.result);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center gap-4 mb-6">
            <Link 
              to="/cases" 
              className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              返回案例列表
            </Link>
          </div>

          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-4">
                <User className="w-6 h-6 text-gray-400" />
                <h1 className="text-2xl font-bold text-gray-900">{caseData.studentName}的申请案例</h1>
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${resultBadge.style}`}>
                  {resultBadge.label}
                </span>
              </div>
              
              <h2 className="text-xl font-semibold text-gray-800 mb-2">
                {`${caseData.university} - ${caseData.major}`}
              </h2>
              
              <div className="flex items-center gap-6 text-gray-600">
                <div className="flex items-center gap-1">
                  <MapPin className="w-4 h-4" />
                  <span>{caseData.country}</span>
                </div>
                <div className="flex items-center gap-1">
                  <BookOpen className="w-4 h-4" />
                  <span>{getDegreeLabel(caseData.degree)}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  <span>{caseData.applicationSeason}</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className={getDifficultyColor(caseData.difficulty)}>
                    {getDifficultyLabel(caseData.difficulty)}
                  </span>
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <button className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-900 transition-colors">
                <Share2 className="w-4 h-4" />
                分享
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Basic Info */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">基本信息</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div className="text-center p-4 bg-gray-50 rounded-lg">
                  <div className="text-2xl font-bold text-gray-900">{caseData.gpa}</div>
                  <div className="text-sm text-gray-500">GPA</div>
                </div>
                <div className="text-center p-4 bg-gray-50 rounded-lg">
                  <div className="text-2xl font-bold text-gray-900">
                    {caseData.toefl || caseData.ielts || '-'}
                  </div>
                  <div className="text-sm text-gray-500">
                    {caseData.toefl ? 'TOEFL' : caseData.ielts ? 'IELTS' : 'N/A'}
                  </div>
                </div>
                <div className="text-center p-4 bg-gray-50 rounded-lg">
                  <div className="text-2xl font-bold text-gray-900">
                    {caseData.gre || caseData.gmat || '-'}
                  </div>
                  <div className="text-sm text-gray-500">
                    {caseData.gre ? 'GRE' : caseData.gmat ? 'GMAT' : 'N/A'}
                  </div>
                </div>
                <div className="text-center p-4 bg-gray-50 rounded-lg">
                  <div className="text-2xl font-bold text-gray-900">{caseData.publications.length}</div>
                  <div className="text-sm text-gray-500">论文发表</div>
                </div>
              </div>
              
              <div className="mt-6">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-sm font-medium text-gray-700">院校背景：</span>
                  <span className="text-sm text-gray-600">{caseData.studentBackground}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-gray-700">成功率：</span>
                  <span className="text-sm text-gray-600">{caseData.successRate}</span>
                </div>
              </div>
            </div>

            {/* Tags */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">标签</h3>
              <div className="flex flex-wrap gap-2">
                {caseData.tags.map((tag, index) => (
                  <span key={index} className="inline-block bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm">
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Background */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">背景经历</h3>
              <div className="space-y-6">
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <Award className="w-5 h-5 text-gray-400" />
                    <h4 className="font-medium text-gray-900">工作经验</h4>
                  </div>
                  <p className="text-gray-600 ml-7">{caseData.workExperience}</p>
                </div>

                {caseData.internships.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <TrendingUp className="w-5 h-5 text-gray-400" />
                      <h4 className="font-medium text-gray-900">实习经历</h4>
                    </div>
                    <div className="ml-7 flex flex-wrap gap-2">
                      {caseData.internships.map((internship, index) => (
                        <span key={index} className="inline-block bg-blue-100 text-blue-700 px-3 py-1 rounded text-sm">
                          {internship}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {caseData.competitions.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <Star className="w-5 h-5 text-gray-400" />
                      <h4 className="font-medium text-gray-900">竞赛获奖</h4>
                    </div>
                    <div className="ml-7 flex flex-wrap gap-2">
                      {caseData.competitions.map((competition, index) => (
                        <span key={index} className="inline-block bg-yellow-100 text-yellow-700 px-3 py-1 rounded text-sm">
                          {competition}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {caseData.researchExperience.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <GraduationCap className="w-5 h-5 text-gray-400" />
                      <h4 className="font-medium text-gray-900">研究经历</h4>
                    </div>
                    <div className="ml-7 flex flex-wrap gap-2">
                      {caseData.researchExperience.map((research, index) => (
                        <span key={index} className="inline-block bg-green-100 text-green-700 px-3 py-1 rounded text-sm">
                          {research}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {caseData.publications.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <BookOpen className="w-5 h-5 text-gray-400" />
                      <h4 className="font-medium text-gray-900">论文发表</h4>
                    </div>
                    <div className="ml-7 space-y-1">
                      {caseData.publications.map((publication, index) => (
                        <div key={index} className="text-gray-600 text-sm">
                          • {publication}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Story */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">申请经历</h3>
              <div className="prose prose-gray max-w-none">
                <p className="text-gray-600 leading-relaxed">{caseData.story}</p>
              </div>
            </div>

            {/* Tips */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">申请建议</h3>
              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-blue-800 leading-relaxed">{caseData.tips}</p>
              </div>
            </div>

            {/* Advisor Comment */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">顾问点评</h3>
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="flex items-center gap-2 mb-3">
                  <User className="w-5 h-5 text-gray-600" />
                  <span className="font-medium text-gray-900">{caseData.advisor}</span>
                </div>
                <p className="text-gray-700 leading-relaxed">{caseData.advisorComment}</p>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-8">
            {/* Timeline */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">申请时间线</h3>
              <div className="space-y-4">
                {caseData.timeline.map((item, index) => (
                  <div key={index} className="flex items-start gap-3">
                    <div className="w-3 h-3 bg-blue-500 rounded-full mt-1.5"></div>
                    <div className="flex-1">
                      <div className="text-sm text-gray-500 mb-1">{item.date}</div>
                      <div className="text-sm text-gray-700">{item.event}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Similar Cases */}
            {similarCases.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">相似案例</h3>
                <div className="space-y-4">
                  {similarCases.map((similarCase) => (
                    <Link
                      key={similarCase.id}
                      to={`/cases/${similarCase.id}`}
                      className="block p-4 border border-gray-200 rounded-lg hover:border-blue-300 hover:shadow-sm transition-all"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-gray-900">{similarCase.studentName}</span>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getResultBadge(similarCase.result).style}`}>
                          {getResultBadge(similarCase.result).label}
                        </span>
                      </div>
                      <div className="text-sm text-gray-600 mb-1">
                        {`${similarCase.university} - ${similarCase.major}`}
                      </div>
                      <div className="text-xs text-gray-500">
                        GPA: {similarCase.gpa} | {similarCase.year}年
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CaseDetail;