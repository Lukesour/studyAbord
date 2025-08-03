import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Search, User, Phone } from 'lucide-react';

const Header: React.FC = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const location = useLocation();
  const navigate = useNavigate();

  const navigation = [
    { name: '首页', href: '/' },
    { name: '学校', href: '/universities' },
    { name: '专业', href: '/majors' },
    { name: '实时数据', href: '/crawled-majors' },
    { name: '案例', href: '/cases' },
    { name: '背景提升', href: '/services' },
    { name: '留学资讯', href: '/articles' },
    { name: '顾问团队', href: '/advisors' },
  ];

  const isActive = (path: string) => {
    return location.pathname === path;
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      // 根据搜索内容智能跳转到相应页面
      const term = searchTerm.toLowerCase();
      if (term.includes('大学') || term.includes('学校') || term.includes('university')) {
        navigate(`/universities?search=${encodeURIComponent(searchTerm)}`);
      } else if (term.includes('专业') || term.includes('major')) {
        navigate(`/majors?search=${encodeURIComponent(searchTerm)}`);
      } else if (term.includes('案例') || term.includes('申请')) {
        navigate(`/cases?search=${encodeURIComponent(searchTerm)}`);
      } else if (term.includes('顾问') || term.includes('老师')) {
        navigate(`/advisors?search=${encodeURIComponent(searchTerm)}`);
      } else {
        // 默认搜索文章
        navigate(`/articles?search=${encodeURIComponent(searchTerm)}`);
      }
      setShowSearch(false);
      setSearchTerm('');
    }
  };

  return (
    <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">指</span>
              </div>
              <span className="text-xl font-bold text-gray-900">指南者留学</span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex space-x-8">
            {navigation.map((item) => (
              <Link
                key={item.name}
                to={item.href}
                className={`px-3 py-2 text-sm font-medium transition-colors ${
                  isActive(item.href)
                    ? 'text-primary-600 border-b-2 border-primary-600'
                    : 'text-gray-700 hover:text-primary-600'
                }`}
              >
                {item.name}
              </Link>
            ))}
          </nav>

          {/* Right side buttons */}
          <div className="hidden md:flex items-center space-x-4">
            {showSearch ? (
              <form onSubmit={handleSearch} className="flex items-center">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="搜索学校、专业、文章..."
                  className="w-64 px-3 py-2 border border-gray-300 rounded-l-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  autoFocus
                />
                <button
                  type="submit"
                  className="px-3 py-2 bg-blue-600 text-white rounded-r-lg hover:bg-blue-700 transition-colors"
                >
                  <Search className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => {setShowSearch(false); setSearchTerm('');}}
                  className="ml-2 p-2 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </form>
            ) : (
              <button 
                onClick={() => setShowSearch(true)}
                className="p-2 text-gray-400 hover:text-gray-600"
              >
                <Search className="w-5 h-5" />
              </button>
            )}
            <Link
              to="/profile"
              className="flex items-center space-x-1 px-3 py-2 text-sm font-medium text-gray-700 hover:text-primary-600"
            >
              <User className="w-4 h-4" />
              <span>个人中心</span>
            </Link>
            <Link
              to="/login"
              className="flex items-center space-x-1 px-4 py-2 text-sm font-medium text-primary-600 hover:text-primary-700"
            >
              <span>登录</span>
            </Link>
            <a
              href="tel:400-183-1832"
              className="flex items-center space-x-1 px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition-colors"
            >
              <Phone className="w-4 h-4" />
              <span>400-183-1832</span>
            </a>
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="p-2 text-gray-400 hover:text-gray-600"
            >
              {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation */}
      {isMenuOpen && (
        <div className="md:hidden bg-white border-t border-gray-200">
          <div className="px-2 pt-2 pb-3 space-y-1">
            {navigation.map((item) => (
              <Link
                key={item.name}
                to={item.href}
                className={`block px-3 py-2 text-base font-medium rounded-md transition-colors ${
                  isActive(item.href)
                    ? 'text-primary-600 bg-primary-50'
                    : 'text-gray-700 hover:text-primary-600 hover:bg-gray-50'
                }`}
                onClick={() => setIsMenuOpen(false)}
              >
                {item.name}
              </Link>
            ))}
            <div className="pt-4 border-t border-gray-200">
              <Link
                to="/login"
                className="block px-3 py-2 text-base font-medium text-primary-600 hover:bg-gray-50 rounded-md"
                onClick={() => setIsMenuOpen(false)}
              >
                登录
              </Link>
              <a
                href="tel:400-183-1832"
                className="block px-3 py-2 text-base font-medium text-primary-600 hover:bg-gray-50 rounded-md"
              >
                客服热线: 400-183-1832
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;