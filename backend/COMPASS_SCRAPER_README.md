# CompassEdu 专业信息爬虫

这是一个专门用于爬取 CompassEdu (https://m.compassedu.hk) 网站专业信息的爬虫系统。

## 功能特点

### 🎯 核心功能
- **智能登录处理**: 自动检测并处理登录需求
- **无限滚动支持**: 自动滚动加载更多专业信息
- **详细信息提取**: 提取专业的完整详细信息
- **数据持久化**: 自动保存到MongoDB数据库
- **API接口**: 提供RESTful API查询数据

### 📊 数据提取内容
- **基本信息**: 专业名称、大学、排名、位置
- **项目信息**: 学费、时长、入学时间、项目规模、平均GPA
- **申请要求**: 学术要求、语言要求、申请截止时间
- **课程设置**: 核心课程、选修课程、专业方向
- **其他信息**: 就业前景、申请建议等

## 快速开始

### 1. 安装依赖
```bash
cd backend
npm install
```

### 2. 配置环境变量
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
npx ts-node src/scripts/testScraper.ts
```

## API 使用指南

### 爬虫控制接口

#### 开始爬取
```http
POST /api/scraper/start
Content-Type: application/json

{
  "headless": false,
  "maxRetries": 3,
  "delayBetweenRequests": 2000,
  "scrollDelay": 1000
}
```

#### 查看进度
```http
GET /api/scraper/progress
```

#### 停止爬取
```http
POST /api/scraper/stop
```

### 数据查询接口

#### 获取专业列表
```http
GET /api/scraper/majors?page=1&limit=20&university=麻省理工&search=金融
```

支持的查询参数：
- `page`: 页码 (默认: 1)
- `limit`: 每页数量 (默认: 20)
- `university`: 大学名称筛选
- `search`: 关键词搜索
- `category`: 专业类别筛选
- `ranking`: 排名筛选
- `sortBy`: 排序字段 (默认: createdAt)
- `sortOrder`: 排序方向 (asc/desc, 默认: desc)

#### 获取专业详情
```http
GET /api/scraper/majors/{id}
```

#### 获取统计信息
```http
GET /api/scraper/statistics
```

#### 清空所有数据
```http
DELETE /api/scraper/majors
```

## 爬虫配置选项

```typescript
interface ScrapingConfig {
  baseUrl: string;           // 基础URL
  maxRetries: number;        // 最大重试次数
  delayBetweenRequests: number; // 请求间延迟(ms)
  scrollDelay: number;       // 滚动延迟(ms)
  pageTimeout: number;       // 页面超时(ms)
  userAgent?: string;        // 用户代理
  headless: boolean;         // 是否无头模式
}
```

## 数据结构

### 专业基本信息
```typescript
interface MajorBasicInfo {
  id: string;
  title: string;
  university: string;
  universityLogo?: string;
  detailUrl: string;
  ranking?: {
    qs?: number;
    times?: number;
    usNews?: number;
  };
  location?: string;
}
```

### 专业详细信息
```typescript
interface MajorDetailInfo extends MajorBasicInfo {
  projectInfo: {
    direction?: string;
    category?: string;
    admissionTime?: string;
    duration?: string;
    tuition?: string;
    programSize?: number;
    averageGPA?: number;
    internationalStudents?: string;
    genderRatio?: string;
    employmentRate?: string;
    averageSalary?: string;
  };
  applicationRequirements?: {
    academicRequirements?: string;
    languageRequirements?: LanguageRequirement[];
    applicationDeadlines?: string;
    additionalRequirements?: string;
  };
  curriculum?: {
    coreSubjects?: string[];
    electiveSubjects?: string[];
    specializations?: string[];
    practicalComponents?: string[];
  };
  additionalInfo?: {
    programDescription?: string;
    careerProspects?: string;
    applicationTips?: string;
    alumniNetwork?: string;
  };
  metadata: {
    scrapedAt: Date;
    sourceUrl: string;
    lastUpdated?: Date;
  };
}
```

## 使用示例

### 1. 通过API启动爬虫
```javascript
// 启动爬虫
const response = await fetch('/api/scraper/start', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    headless: false,
    delayBetweenRequests: 3000
  })
});

// 监控进度
const checkProgress = setInterval(async () => {
  const progress = await fetch('/api/scraper/progress').then(r => r.json());
  console.log(`进度: ${progress.progress.scrapedMajors}/${progress.progress.totalMajors}`);
  
  if (progress.progress.status === 'completed') {
    clearInterval(checkProgress);
    console.log('爬取完成！');
  }
}, 5000);
```

### 2. 查询数据
```javascript
// 搜索MIT的金融专业
const majors = await fetch('/api/scraper/majors?university=麻省理工&search=金融')
  .then(r => r.json());

// 获取Top 50大学的专业
const topMajors = await fetch('/api/scraper/majors?ranking=50&sortBy=ranking.qs')
  .then(r => r.json());
```

### 3. 直接使用爬虫类
```typescript
import { CompassEduScraper } from './utils/compassScraper';

const scraper = new CompassEduScraper({
  headless: true,
  delayBetweenRequests: 2000
});

const result = await scraper.scrapeAllMajors();
console.log(`爬取了 ${result.totalScraped} 个专业`);
```

## 注意事项

### 🚨 重要提醒
1. **遵守网站条款**: 请确保遵守目标网站的使用条款和robots.txt
2. **合理使用频率**: 避免过于频繁的请求，建议设置适当的延迟
3. **数据使用规范**: 爬取的数据仅供学习和研究使用
4. **网站结构变化**: 如果网站结构发生变化，可能需要更新选择器

### ⚙️ 性能优化
1. **批量处理**: 爬虫支持批量处理多个专业
2. **错误重试**: 自动重试失败的请求
3. **资源过滤**: 自动过滤图片、样式等不必要的资源
4. **内存管理**: 及时释放浏览器资源

### 🐛 故障排除
1. **登录问题**: 如果遇到登录要求，爬虫会尝试自动处理
2. **加载超时**: 可以调整 `pageTimeout` 配置
3. **反爬虫**: 增加 `delayBetweenRequests` 延迟
4. **数据不完整**: 检查网站结构是否发生变化

## 开发和扩展

### 添加新的数据字段
1. 更新 `types/compass.ts` 中的类型定义
2. 修改 `models/Major.ts` 中的数据库模型
3. 更新 `utils/compassScraper.ts` 中的提取逻辑

### 自定义选择器
如果网站结构发生变化，可以在 `extractMajorDetails` 方法中更新CSS选择器。

### 添加新的爬取目标
可以参考现有代码结构，创建新的爬虫类来处理其他网站。

## 许可证

本项目仅供学习和研究使用。请遵守相关法律法规和网站使用条款。