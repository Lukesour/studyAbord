import React, { useState } from 'react';
import { 
  Briefcase, 
  Trophy, 
  BookOpen, 
  Users, 
  Globe, 
  Star, 
  CheckCircle, 
  ArrowRight,
  Clock,
  Target,
  Award,
  TrendingUp
} from 'lucide-react';

const Services: React.FC = () => {
  const [activeTab, setActiveTab] = useState('internship');

  const serviceCategories = [
    { id: 'internship', name: '名企实习', icon: Briefcase },
    { id: 'competition', name: '高频竞赛', icon: Trophy },
    { id: 'research', name: '科研项目', icon: BookOpen },
    { id: 'leadership', name: '领导力培养', icon: Users },
    { id: 'language', name: '语言培训', icon: Globe },
    { id: 'consulting', name: '个性化咨询', icon: Star }
  ];

  const internshipServices = [
    {
      title: '顶级投行实习',
      company: 'Goldman Sachs, JP Morgan, Morgan Stanley',
      duration: '8-12周',
      description: '获得顶级投行实习机会，积累金融行业经验',
      features: ['简历优化', '面试培训', '导师指导', '项目实战'],
      price: '咨询定价',
      popular: true
    },
    {
      title: '科技公司实习',
      company: 'Google, Microsoft, Facebook, Amazon',
      duration: '10-16周',
      description: '在全球顶级科技公司获得技术实习经验',
      features: ['技术面试准备', '编程能力提升', '项目经验', '推荐信'],
      price: '咨询定价',
      popular: false
    },
    {
      title: '咨询公司实习',
      company: 'McKinsey, BCG, Bain & Company',
      duration: '8-10周',
      description: '在顶级管理咨询公司获得商业分析经验',
      features: ['案例面试培训', '商业思维培养', '客户项目参与', '职业规划'],
      price: '咨询定价',
      popular: false
    }
  ];

  const competitionServices = [
    {
      title: 'ACM国际大学生程序设计竞赛',
      category: '编程竞赛',
      level: '国际级',
      description: '全球最权威的大学生编程竞赛，提升算法和编程能力',
      features: ['算法训练', '团队协作', '竞赛指导', '获奖保障'],
      successRate: '85%',
      popular: true
    },
    {
      title: 'Kaggle数据科学竞赛',
      category: '数据科学',
      level: '国际级',
      description: '全球最大的数据科学竞赛平台，提升数据分析能力',
      features: ['数据分析培训', '机器学习指导', '项目实战', '排名提升'],
      successRate: '78%',
      popular: false
    },
    {
      title: '商业案例竞赛',
      category: '商业分析',
      level: '国家级',
      description: '提升商业分析和战略思维能力的权威竞赛',
      features: ['案例分析培训', '演讲技巧', '团队合作', '商业思维'],
      successRate: '82%',
      popular: false
    }
  ];

  const researchServices = [
    {
      title: '人工智能研究项目',
      field: '计算机科学',
      duration: '6-12个月',
      description: '参与前沿AI研究，发表高质量学术论文',
      features: ['导师指导', '论文发表', '会议参与', '研究经验'],
      publications: '平均1-2篇论文',
      popular: true
    },
    {
      title: '生物医学研究项目',
      field: '生物医学',
      duration: '8-15个月',
      description: '参与生物医学前沿研究，积累科研经验',
      features: ['实验设计', '数据分析', '论文撰写', '学术交流'],
      publications: '平均1篇论文',
      popular: false
    },
    {
      title: '金融量化研究',
      field: '金融工程',
      duration: '4-8个月',
      description: '参与量化金融研究，提升数学建模能力',
      features: ['模型构建', '数据分析', '策略开发', '回测验证'],
      publications: '研究报告',
      popular: false
    }
  ];

  const renderServiceContent = () => {
    switch (activeTab) {
      case 'internship':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {internshipServices.map((service, index) => (
              <div key={index} className={`bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow p-6 ${service.popular ? 'ring-2 ring-blue-500' : ''}`}>
                {service.popular && (
                  <div className="flex justify-center mb-4">
                    <span className="bg-blue-500 text-white px-3 py-1 rounded-full text-sm font-medium">
                      热门推荐
                    </span>
                  </div>
                )}
                <div className="text-center mb-4">
                  <Briefcase className="w-12 h-12 text-blue-600 mx-auto mb-3" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">{service.title}</h3>
                  <p className="text-sm text-gray-600 mb-2">{service.company}</p>
                  <div className="flex items-center justify-center gap-2 text-sm text-gray-500">
                    <Clock className="w-4 h-4" />
                    {service.duration}
                  </div>
                </div>
                <p className="text-gray-600 text-sm mb-4">{service.description}</p>
                <div className="space-y-2 mb-6">
                  {service.features.map((feature, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      <span className="text-sm text-gray-600">{feature}</span>
                    </div>
                  ))}
                </div>
                <div className="text-center">
                  <div className="text-lg font-semibold text-gray-900 mb-3">{service.price}</div>
                  <button className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors">
                    立即咨询
                  </button>
                </div>
              </div>
            ))}
          </div>
        );
      
      case 'competition':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {competitionServices.map((service, index) => (
              <div key={index} className={`bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow p-6 ${service.popular ? 'ring-2 ring-blue-500' : ''}`}>
                {service.popular && (
                  <div className="flex justify-center mb-4">
                    <span className="bg-blue-500 text-white px-3 py-1 rounded-full text-sm font-medium">
                      热门推荐
                    </span>
                  </div>
                )}
                <div className="text-center mb-4">
                  <Trophy className="w-12 h-12 text-yellow-600 mx-auto mb-3" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">{service.title}</h3>
                  <div className="flex items-center justify-center gap-4 text-sm text-gray-600 mb-2">
                    <span className="bg-gray-100 px-2 py-1 rounded">{service.category}</span>
                    <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded">{service.level}</span>
                  </div>
                </div>
                <p className="text-gray-600 text-sm mb-4">{service.description}</p>
                <div className="space-y-2 mb-4">
                  {service.features.map((feature, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      <span className="text-sm text-gray-600">{feature}</span>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm text-gray-600">获奖率</span>
                  <span className="text-lg font-semibold text-green-600">{service.successRate}</span>
                </div>
                <button className="w-full bg-yellow-600 text-white py-2 px-4 rounded-lg hover:bg-yellow-700 transition-colors">
                  立即报名
                </button>
              </div>
            ))}
          </div>
        );
      
      case 'research':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {researchServices.map((service, index) => (
              <div key={index} className={`bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow p-6 ${service.popular ? 'ring-2 ring-blue-500' : ''}`}>
                {service.popular && (
                  <div className="flex justify-center mb-4">
                    <span className="bg-blue-500 text-white px-3 py-1 rounded-full text-sm font-medium">
                      热门推荐
                    </span>
                  </div>
                )}
                <div className="text-center mb-4">
                  <BookOpen className="w-12 h-12 text-green-600 mx-auto mb-3" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">{service.title}</h3>
                  <div className="flex items-center justify-center gap-4 text-sm text-gray-600 mb-2">
                    <span className="bg-gray-100 px-2 py-1 rounded">{service.field}</span>
                    <div className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {service.duration}
                    </div>
                  </div>
                </div>
                <p className="text-gray-600 text-sm mb-4">{service.description}</p>
                <div className="space-y-2 mb-4">
                  {service.features.map((feature, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      <span className="text-sm text-gray-600">{feature}</span>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm text-gray-600">预期成果</span>
                  <span className="text-sm font-semibold text-green-600">{service.publications}</span>
                </div>
                <button className="w-full bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors">
                  申请参与
                </button>
              </div>
            ))}
          </div>
        );
      
      default:
        return (
          <div className="text-center py-12">
            <div className="text-gray-500">该服务正在开发中，敬请期待...</div>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">背景提升服务</h1>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              全方位提升申请竞争力，助你获得梦校录取
            </p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-sm p-6 text-center">
            <Target className="w-8 h-8 text-blue-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-gray-900">95%</div>
            <div className="text-sm text-gray-600">服务满意度</div>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-6 text-center">
            <Award className="w-8 h-8 text-yellow-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-gray-900">1000+</div>
            <div className="text-sm text-gray-600">成功案例</div>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-6 text-center">
            <TrendingUp className="w-8 h-8 text-green-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-gray-900">80%</div>
            <div className="text-sm text-gray-600">录取率提升</div>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-6 text-center">
            <Users className="w-8 h-8 text-purple-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-gray-900">50+</div>
            <div className="text-sm text-gray-600">专业导师</div>
          </div>
        </div>

        {/* Service Categories */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
          <div className="flex flex-wrap gap-2 mb-6">
            {serviceCategories.map((category) => {
              const Icon = category.icon;
              return (
                <button
                  key={category.id}
                  onClick={() => setActiveTab(category.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                    activeTab === category.id
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {category.name}
                </button>
              );
            })}
          </div>

          {/* Service Content */}
          {renderServiceContent()}
        </div>

        {/* CTA Section */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg shadow-lg p-8 text-center text-white">
          <h2 className="text-2xl font-bold mb-4">准备开始你的背景提升之旅？</h2>
          <p className="text-lg mb-6 opacity-90">
            我们的专业团队将为你量身定制最适合的背景提升方案
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button className="bg-white text-blue-600 px-6 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors">
              免费咨询
            </button>
            <button className="border-2 border-white text-white px-6 py-3 rounded-lg font-semibold hover:bg-white hover:text-blue-600 transition-colors">
              查看更多服务
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Services;