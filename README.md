# 指南者留学平台

一个功能完整的留学申请平台，仿照指南者留学网站 (https://m.compassedu.hk/) 开发，提供全方位的留学服务。

## 🌟 主要功能

### 核心页面
- **首页** - 平台介绍和快速导航
- **院校库** - 全球顶尖院校搜索和筛选
- **专业库** - 热门专业详细信息和申请要求
- **申请案例** - 真实学生申请经验分享
- **背景提升** - 实习、竞赛、科研等服务
- **留学资讯** - 最新留学动态和申请指南
- **顾问团队** - 专业留学顾问介绍和预约
- **个人中心** - 用户信息管理和申请进度跟踪

### 特色功能
- 🔍 **智能搜索** - 全站统一搜索，智能识别搜索内容
- 📱 **移动端优化** - 完美适配手机和平板设备
- 🎨 **现代化UI** - 基于Tailwind CSS的美观界面
- ⚡ **快速响应** - 优化的性能和用户体验

## 🛠 技术栈

### 前端
- **React 18** + TypeScript - 现代化前端框架
- **Tailwind CSS** - 实用优先的CSS框架
- **React Router** - 单页应用路由管理
- **Lucide React** - 美观的图标库

### 后端
- **Node.js** + Express - 服务端框架
- **TypeScript** - 类型安全的JavaScript
- **MongoDB** + Mongoose - 数据库和ODM
- **CORS** + Helmet - 安全中间件

## 🚀 快速开始

### 环境要求
- Node.js (v16 或更高版本)
- MongoDB (可选，项目包含模拟数据)

### 安装步骤

1. **克隆项目**
```bash
git clone <repository-url>
cd study-abroad-platform
```

2. **安装依赖**
```bash
# 安装前端依赖
cd frontend
npm install

# 安装后端依赖
cd ../backend
npm install
```

3. **启动开发服务器**

**后端服务 (端口 3001)**
```bash
cd backend
npm run dev
```

**前端服务 (端口 3000)**
```bash
cd frontend
npm start
```

4. **访问应用**
- 前端: http://localhost:3000
- 后端API: http://localhost:3001

## 📁 项目结构

```
study-abroad-platform/
├── frontend/                 # React前端应用
│   ├── public/              # 静态资源
│   ├── src/
│   │   ├── components/      # 可复用组件
│   │   │   ├── Header.tsx   # 导航头部
│   │   │   ├── Footer.tsx   # 页脚
│   │   │   └── Layout.tsx   # 布局组件
│   │   ├── pages/           # 页面组件
│   │   │   ├── Home.tsx     # 首页
│   │   │   ├── Universities.tsx  # 院校库
│   │   │   ├── Majors.tsx   # 专业库
│   │   │   ├── Cases.tsx    # 申请案例
│   │   │   ├── Services.tsx # 背景提升
│   │   │   ├── Articles.tsx # 留学资讯
│   │   │   ├── Advisors.tsx # 顾问团队
│   │   │   ├── Profile.tsx  # 个人中心
│   │   │   └── Login.tsx    # 登录页面
│   │   ├── App.tsx          # 主应用组件
│   │   └── index.css        # 全局样式
│   ├── package.json
│   └── tailwind.config.js   # Tailwind配置
├── backend/                 # Node.js后端API
│   ├── src/
│   │   ├── routes/          # API路由
│   │   │   ├── auth.ts      # 认证相关
│   │   │   ├── universities.ts  # 院校数据
│   │   │   ├── majors.ts    # 专业数据
│   │   │   ├── cases.ts     # 案例数据
│   │   │   ├── advisors.ts  # 顾问数据
│   │   │   └── articles.ts  # 文章数据
│   │   ├── models/          # 数据模型
│   │   └── index.ts         # 服务器入口
│   └── package.json
├── package.json             # 根目录配置
└── README.md               # 项目说明
```

## 🔌 API接口

### 主要端点
- `GET /api/health` - 健康检查
- `GET /api/universities` - 获取院校列表
- `GET /api/majors` - 获取专业列表
- `GET /api/cases` - 获取申请案例
- `GET /api/advisors` - 获取顾问信息
- `GET /api/articles` - 获取文章列表

### 查询参数
- `page` - 页码 (默认: 1)
- `limit` - 每页数量 (默认: 12)
- `search` - 搜索关键词
- `category` - 分类筛选
- `country` - 国家筛选

## 📱 移动端适配

项目完全适配移动端设备，包括：
- 响应式布局设计
- 触摸友好的交互元素
- 移动端优化的导航菜单
- 适配不同屏幕尺寸

## 🎨 设计特色

- **现代化界面** - 简洁美观的设计风格
- **一致性体验** - 统一的视觉语言和交互模式
- **无障碍访问** - 支持键盘导航和屏幕阅读器
- **性能优化** - 快速加载和流畅动画

## 🔧 开发说明

### 添加新页面
1. 在 `frontend/src/pages/` 创建新组件
2. 在 `frontend/src/App.tsx` 添加路由
3. 在 `frontend/src/components/Header.tsx` 添加导航链接

### 添加新API
1. 在 `backend/src/routes/` 创建路由文件
2. 在 `backend/src/index.ts` 注册路由
3. 添加相应的数据模型和业务逻辑

### 样式开发
- 使用 Tailwind CSS 实用类
- 遵循移动优先的响应式设计
- 保持设计系统的一致性

## 🤝 贡献指南

1. Fork 项目仓库
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 创建 Pull Request

## 📄 许可证

本项目仅供学习和参考使用。

## 📞 联系方式

如有问题或建议，请通过以下方式联系：
- 创建 Issue
- 发送 Pull Request

---

**注意**: 本项目是对指南者留学网站的功能实现，仅用于技术学习和展示目的。