import React from 'react';
import { Link } from 'react-router-dom';

const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear();

  const footerLinks = {
    services: [
      { name: '留学全套服务', href: '/services/full' },
      { name: '背景提升规划', href: '/services/background' },
      { name: '选校定位', href: '/services/selection' },
      { name: '文书指导', href: '/services/essay' },
    ],
    resources: [
      { name: '院校库', href: '/universities' },
      { name: '专业库', href: '/majors' },
      { name: '申请案例', href: '/cases' },
      { name: '录取报告', href: '/reports' },
    ],
    tools: [
      { name: '选校工具', href: '/tools/selection' },
      { name: '排名查询', href: '/tools/ranking' },
      { name: '认证查询', href: '/tools/verification' },
      { name: '南极星', href: '/tools/nanjistar' },
    ],
    about: [
      { name: '关于我们', href: '/about' },
      { name: '顾问团队', href: '/advisors' },
      { name: '联系我们', href: '/contact' },
      { name: '用户协议', href: '/terms' },
    ],
  };

  return (
    <footer className="bg-gray-900 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
          {/* Logo and Description */}
          <div className="lg:col-span-1">
            <div className="flex items-center space-x-2 mb-4">
              <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">指</span>
              </div>
              <span className="text-xl font-bold">指南者留学</span>
            </div>
            <p className="text-gray-400 text-sm mb-4">
              专注名校研究生申请，为您提供专业的留学规划和申请服务。
            </p>
            <div className="text-sm text-gray-400">
              <p>客服热线：400-183-1832</p>
              <p>工作时间：9:00-18:00</p>
            </div>
          </div>

          {/* Services */}
          <div>
            <h3 className="text-lg font-semibold mb-4">产品服务</h3>
            <ul className="space-y-2">
              {footerLinks.services.map((link) => (
                <li key={link.name}>
                  <Link
                    to={link.href}
                    className="text-gray-400 hover:text-white text-sm transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h3 className="text-lg font-semibold mb-4">留学资源</h3>
            <ul className="space-y-2">
              {footerLinks.resources.map((link) => (
                <li key={link.name}>
                  <Link
                    to={link.href}
                    className="text-gray-400 hover:text-white text-sm transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Tools */}
          <div>
            <h3 className="text-lg font-semibold mb-4">实用工具</h3>
            <ul className="space-y-2">
              {footerLinks.tools.map((link) => (
                <li key={link.name}>
                  <Link
                    to={link.href}
                    className="text-gray-400 hover:text-white text-sm transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* About */}
          <div>
            <h3 className="text-lg font-semibold mb-4">关于我们</h3>
            <ul className="space-y-2">
              {footerLinks.about.map((link) => (
                <li key={link.name}>
                  <Link
                    to={link.href}
                    className="text-gray-400 hover:text-white text-sm transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="border-t border-gray-800 mt-8 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="text-sm text-gray-400 mb-4 md:mb-0">
              <p>
                © {currentYear} 指南者留学 版权所有 |{' '}
                <a href="#" className="hover:text-white transition-colors">
                  苏ICP备14022410号
                </a>
              </p>
            </div>
            <div className="flex space-x-6">
              <button className="text-sm text-gray-400 hover:text-white transition-colors">
                隐私政策
              </button>
              <button className="text-sm text-gray-400 hover:text-white transition-colors">
                服务条款
              </button>
              <button className="text-sm text-gray-400 hover:text-white transition-colors">
                网站地图
              </button>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;