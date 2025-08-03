# CompassEdu 专业信息爬虫系统

## 🎯 项目概述

我已经为你设计并实现了一个完整的CompassEdu专业信息爬虫系统，能够自动爬取 https://m.compassedu.hk 网站上的所有专业详细信息。

## ✨ 核心功能

### 🕷️ 智能爬虫引擎
- **自动登录处理**: 智能检测并处理可能的登录需求
- **无限滚动支持**: 自动滚动加载更多专业和详情内容
- **重试机制**: 失败请求自动重试，提高成功率
- **反爬虫对策**: 合理的延迟和用户代理设置

### 📊 全面数据提取
- **基本信息**: 专业名称、大学、排名、位置
- **项目详情**: 学费、时长、入学时间、项目规模、平均GPA
- **申请要求**: 学术要求、语言要求、申请截止时间
- **课程设置**: 核心课程、选修课程、专业方向
- **其他信息**: 就业前景、申请建议、校友网络

### 🗄️ 数据持久化
- **MongoDB存储**: 结构化存储所有爬取数据
- **智能去重**: 基于专业ID自动去重和更新
- **索引优化**: 针对查询场景优化的数据库索引

### 🌐 RESTful API
- **爬虫控制**: 启动、停止、进度监控
- **数据查询**: 分页、搜索、筛选、排序
- **统计分析**: 数据统计和分析接口

### 📝 完善日志
- **分级日志**: ERROR、WARN、INFO、DEBUG四个级别
- **文件记录**: 自动保存到日志文件
- **实时监控**: 控制台实时输出

## 🏗️ 系统架构

```
CompassEdu爬虫系统
├── 后端 (Node.js + TypeScript)
│   ├── 爬虫引擎 (Puppeteer)
│   ├── 数据模型 (Mongoose)
│   ├── API接口 (Express)
│   ├── 日志系统 (自定义Logger)
│   └── 测试脚本
├── 前端 (React + TypeScript)
│   └── 爬虫控制界面
└── 数据库 (MongoDB)
    └── 专业信息存储
```

## 📁 文件结构

```
backend/
├── src/
│   ├── types/
│   │   └── compass.ts              # 类型定义
│   ├── utils/
│   │   ├── compassScraper.ts       # 核心爬虫类
│   │   └── logger.ts               # 日志系统
│   ├── models/
│   │   └── Major.ts                # 数据模型
│   ├── controllers/
│   │   └── scraperController.ts    # API控制器
│   ├── routes/
│   │   └── scraper.ts              # API路由
│   ├── scripts/
│   │   ├── testScraper.ts          # 测试脚本
│   │   └── compassExample.ts       # 使用示例
│   └── index.ts                    # 主应用
├── logs/                           # 日志文件目录
└── COMPASS_SCRAPER_README.md       # 详细文档

frontend/
└── src/
    └── components/
        └── ScraperControl.tsx      # 爬虫控制界面
```

## 🚀 快速开始

### 1. 安装依赖
```bash
cd backend
npm install
```

### 2. 配置环境
创建 `.env` 文件：
```env
MONGODB_URI=mongodb://localhost:27017/studyabroad
NODE_ENV=development
PORT=5001
```

### 3. 启动服务
```bash
npm run dev
```

### 4. 运行爬虫测试
```bash
npm run scraper:test
```

## 🎮 使用方式

### 方式一：API接口控制
```javascript
// 启动爬虫
fetch('/api/scraper/start', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    headless: false,
    delayBetweenRequests: 3000
  })
});

// 查看进度
fetch('/api/scraper/progress');

// 查询数据
fetch('/api/scraper/majors?university=麻省理工&search=金融');
```

### 方式二：直接使用爬虫类
```typescript
import { CompassEduScraper } from './utils/compassScraper';

const scraper = new CompassEduScraper({
  headless: true,
  delayBetweenRequests: 2000
});

const result = await scraper.scrapeAllMajors();
```

### 方式三：前端控制界面
访问前端应用，使用可视化界面控制爬虫。

## 📊 数据示例

```json
{
  "id": "65569",
  "title": "麻省理工学院金融硕士",
  "university": "麻省理工学院",
  "ranking": { "qs": 1 },
  "projectInfo": {
    "tuition": "80718美元/年",
    "duration": "12或18个月",
    "averageGPA": 3.82,
    "category": "STEM"
  },
  "applicationRequirements": {
    "languageRequirements": "TOEFL/IELTS",
    "applicationDeadlines": "1月截止"
  },
  "metadata": {
    "scrapedAt": "2025-01-02T...",
    "sourceUrl": "https://m.compassedu.hk/majr/65569"
  }
}
```

## 🔧 配置选项

```typescript
interface ScrapingConfig {
  baseUrl: string;           // 基础URL
  maxRetries: number;        // 最大重试次数 (推荐: 3)
  delayBetweenRequests: number; // 请求间延迟ms (推荐: 2000-5000)
  scrollDelay: number;       // 滚动延迟ms (推荐: 1000-2000)
  pageTimeout: number;       // 页面超时ms (默认: 30000)
  headless: boolean;         // 无头模式 (生产环境推荐: true)
}
```

## 🛡️ 安全和合规

### 反爬虫对策
- ✅ 合理的请求延迟 (2-5秒)
- ✅ 真实的用户代理
- ✅ 自动重试机制
- ✅ 错误处理和恢复

### 使用规范
- ⚠️ 仅供学习和研究使用
- ⚠️ 遵守网站使用条款
- ⚠️ 避免过于频繁的请求
- ⚠️ 尊重网站的robots.txt

## 📈 性能优化

### 已实现的优化
- 🚀 资源过滤 (图片、样式等)
- 🚀 批量数据处理
- 🚀 数据库索引优化
- 🚀 内存管理和资源释放

### 建议的配置
- **开发环境**: headless=false, delay=3000ms
- **生产环境**: headless=true, delay=2000ms
- **大规模爬取**: 增加延迟到5000ms

## 🔍 监控和调试

### 日志级别
- **ERROR**: 严重错误
- **WARN**: 警告信息
- **INFO**: 一般信息
- **DEBUG**: 调试信息

### 监控指标
- 爬取成功率
- 平均响应时间
- 错误类型分布
- 数据完整性

## 🚨 故障排除

### 常见问题
1. **登录问题**: 爬虫会自动尝试处理
2. **加载超时**: 增加 `pageTimeout` 配置
3. **反爬虫**: 增加 `delayBetweenRequests`
4. **数据不完整**: 检查网站结构变化

### 调试技巧
1. 设置 `headless: false` 观察浏览器行为
2. 查看日志文件了解详细错误
3. 使用测试脚本验证功能
4. 检查网络连接和数据库状态

## 🔮 扩展建议

### 功能扩展
- 📧 邮件通知完成状态
- 📊 数据可视化图表
- 🔄 定时自动更新
- 📱 移动端适配

### 技术扩展
- 🐳 Docker容器化部署
- ☁️ 云服务器部署
- 🔗 多数据源整合
- 🤖 AI数据分析

## 📞 技术支持

如果在使用过程中遇到问题，可以：
1. 查看详细文档 `COMPASS_SCRAPER_README.md`
2. 运行测试脚本验证环境
3. 检查日志文件排查问题
4. 调整配置参数优化性能

---

**🎉 恭喜！你现在拥有了一个功能完整、性能优秀的CompassEdu专业信息爬虫系统！**