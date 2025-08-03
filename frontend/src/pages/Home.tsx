import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Star, Users, Award, BookOpen, TrendingUp, Phone } from 'lucide-react';

const Home: React.FC = () => {
  const stats = [
    { label: '成功案例', value: '10000+', icon: Award },
    { label: '合作院校', value: '500+', icon: BookOpen },
    { label: '专业顾问', value: '200+', icon: Users },
    { label: '录取率', value: '95%', icon: TrendingUp },
  ];

  const services = [
    {
      title: '留学全套服务',
      description: '从选校到申请，一站式留学服务',
      features: ['个性化选校', '文书指导', '申请跟踪', '签证辅导'],
      price: '咨询定价',
      popular: true,
    },
    {
      title: '背景提升规划',
      description: '提升申请竞争力的专业规划',
      features: ['实习推荐', '科研项目', '竞赛指导', '语言培训'],
      price: '咨询定价',
      popular: false,
    },
    {
      title: '选校定位服务',
      description: '精准匹配最适合的院校和专业',
      features: ['院校分析', '专业匹配', '录取预测', '方案制定'],
      price: '咨询定价',
      popular: false,
    },
  ];

  const testimonials = [
    {
      name: '张同学',
      university: '哥伦比亚大学',
      major: '计算机科学',
      content: '感谢指南者留学的专业指导，让我成功拿到了梦校的offer！',
      rating: 5,
    },
    {
      name: '李同学',
      university: '斯坦福大学',
      major: '商业分析',
      content: '顾问老师非常专业，从选校到文书都给了很多有用的建议。',
      rating: 5,
    },
    {
      name: '王同学',
      university: '麻省理工学院',
      major: '电子工程',
      content: '背景提升服务很棒，帮我找到了很好的实习机会。',
      rating: 5,
    },
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary-600 to-primary-800 text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold mb-6">
              指南者留学
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-primary-100">
              专注名校研究生申请 · 选校/定位/规划 必备工具
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                to="/consultation"
                className="bg-white text-primary-600 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors inline-flex items-center justify-center"
              >
                免费咨询
                <ArrowRight className="ml-2 w-5 h-5" />
              </Link>
              <a
                href="tel:400-183-1832"
                className="border-2 border-white text-white px-8 py-3 rounded-lg font-semibold hover:bg-white hover:text-primary-600 transition-colors inline-flex items-center justify-center"
              >
                <Phone className="mr-2 w-5 h-5" />
                400-183-1832
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => {
              const Icon = stat.icon;
              return (
                <div key={index} className="text-center">
                  <div className="inline-flex items-center justify-center w-12 h-12 bg-primary-100 text-primary-600 rounded-lg mb-4">
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="text-3xl font-bold text-gray-900 mb-2">{stat.value}</div>
                  <div className="text-gray-600">{stat.label}</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">产品服务</h2>
            <p className="text-xl text-gray-600">为您提供全方位的留学申请服务</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {services.map((service, index) => (
              <div
                key={index}
                className={`relative bg-white rounded-xl shadow-lg p-8 border-2 transition-transform hover:scale-105 ${
                  service.popular ? 'border-primary-500' : 'border-gray-200'
                }`}
              >
                {service.popular && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <span className="bg-primary-500 text-white px-4 py-1 rounded-full text-sm font-semibold">
                      热门推荐
                    </span>
                  </div>
                )}
                <h3 className="text-xl font-bold text-gray-900 mb-4">{service.title}</h3>
                <p className="text-gray-600 mb-6">{service.description}</p>
                <ul className="space-y-2 mb-6">
                  {service.features.map((feature, featureIndex) => (
                    <li key={featureIndex} className="flex items-center text-gray-700">
                      <div className="w-2 h-2 bg-primary-500 rounded-full mr-3"></div>
                      {feature}
                    </li>
                  ))}
                </ul>
                <div className="text-2xl font-bold text-primary-600 mb-6">{service.price}</div>
                <button className="w-full bg-primary-600 text-white py-3 rounded-lg font-semibold hover:bg-primary-700 transition-colors">
                  了解详情
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">学员反馈</h2>
            <p className="text-xl text-gray-600">听听我们学员的真实声音</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <div key={index} className="bg-white rounded-xl shadow-lg p-6">
                <div className="flex items-center mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="w-5 h-5 text-yellow-400 fill-current" />
                  ))}
                </div>
                <p className="text-gray-700 mb-4">"{testimonial.content}"</p>
                <div className="border-t pt-4">
                  <div className="font-semibold text-gray-900">{testimonial.name}</div>
                  <div className="text-sm text-gray-600">
                    {testimonial.university} · {testimonial.major}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-primary-600 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold mb-4">开启您的留学之路</h2>
          <p className="text-xl text-primary-100 mb-8">
            立即联系我们，获取专业的留学规划建议
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/consultation"
              className="bg-white text-primary-600 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors inline-flex items-center justify-center"
            >
              免费咨询
              <ArrowRight className="ml-2 w-5 h-5" />
            </Link>
            <Link
              to="/cases"
              className="border-2 border-white text-white px-8 py-3 rounded-lg font-semibold hover:bg-white hover:text-primary-600 transition-colors"
            >
              查看成功案例
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;