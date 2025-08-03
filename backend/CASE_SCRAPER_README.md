# CompassEdu 案例爬虫系统

这是一个专门用于爬取 CompassEdu 网站案例信息的系统，支持从 https://m.compassedu.hk/offer/0/1 爬取各种录取案例的详细信息。

## 功能特性

- 🕷️ **智能爬虫**: 自动滚动加载更多案例，支持动态内容抓取
- 🏗️ **三级数据结构**: 学校 -> 专业 -> 案例的层次化存储
- 💾 **双重存储**: 支持JSON文件和PostgreSQL数据库存储
- 📊 **详细信息提取**: 提取学生背景、考试成绩、申请经历等完整信息
- 🔍 **高级搜索**: 支持多维度筛选和搜索案例
- 📈 **统计分析**: 提供录取率、GPA分布等统计信息
- 🎯 **智能标签**: 自动生成案例标签便于分类

### ✅ 最新修复 (2025-08-03)

- **修复滚动逻辑**: 滚动加载仅在案例列表页面 (https://m.compassedu.hk/offer/0/1) 进行
- **优化详情页处理**: 案例详情页面不再进行不必要的滚动操作
- **改进选择器**: 针对CompassEdu网站优化了案例识别选择器
- **增强加载机制**: 改进了滚动触发和事件处理机制

## 系统架构

### 数据库设计 (PostgreSQL)

```
universities (大学表)
├── id, name, name_en, logo_url
├── country, region, qs_ranking
└── website, created_at, updated_at

majors (专业表)
├── id, university_id, name, name_en
├── degree_type, category, subcategory
└── created_at, updated_at

admission_cases (案例表)
├── id, university_id, major_id
├── title, case_url, student_info
├── test_scores, experiences
├── application_details, additional_info
└── scraped_at, data_quality_score

case_tags (标签表)
└── case_id, tag_name, tag_category
```

### 核心组件

1. **CaseScraper**: 核心爬虫类，负责数据抓取
2. **CaseDataService**: 数据服务层，处理数据库操作
3. **CaseScraperController**: API控制器，提供REST接口
4. **PostgreSQL连接池**: 高效的数据库连接管理

## 安装和配置

### 1. 安装依赖

```bash
cd backend
npm install
```

### 2. 配置环境变量

创建 `.env` 文件：

```env
# PostgreSQL配置
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=studyabroad_cases
POSTGRES_USER=postgres
POSTGRES_PASSWORD=your_password

# 其他配置
NODE_ENV=development
PORT=5001
```

### 3. 设置PostgreSQL数据库

```bash
# 创建数据库
createdb studyabroad_cases

# 或使用psql
psql -U postgres -c "CREATE DATABASE studyabroad_cases;"
```

### 4. 启动服务器

```bash
npm run dev
```

服务器启动后会自动初始化PostgreSQL表结构。

## 使用方法

### 命令行脚本

```bash
# 修复测试 (验证修复后的功能，20个案例)
npm run case-scraper:fixed-test

# 基础测试 (5个案例，快速验证)
npm run case-scraper:basic-test

# 测试模式 (10个案例，显示浏览器)
npm run case-scraper:test

# 标准模式 (100个案例，显示浏览器)
npm run case-scraper:run

# 无头模式 (500个案例)
npm run case-scraper:headless

# 完整模式 (1000个案例，保存到数据库)
npm run case-scraper:full

# 数据库测试 (测试数据库保存功能)
npm run case-scraper:db
```

### API接口

#### 爬虫控制

```bash
# 启动爬虫
POST /api/case-scraper/start
{
  "headless": true,
  "maxCases": 100,
  "maxScrolls": 200,
  "delay": 3000
}

# 停止爬虫
POST /api/case-scraper/stop

# 获取进度
GET /api/case-scraper/progress
```

#### 数据查询

```bash
# 搜索案例
GET /api/case-scraper/cases/search?keywords=MIT&admissionResult=offer&page=1&pageSize=20

# 获取案例详情
GET /api/case-scraper/cases/123

# 获取统计信息
GET /api/case-scraper/cases/statistics

# 获取大学列表
GET /api/case-scraper/universities

# 获取专业列表
GET /api/case-scraper/majors?universityId=1
```

#### 数据库管理

```bash
# 测试数据库连接
GET /api/case-scraper/database/test

# 初始化数据库表
POST /api/case-scraper/database/init
```

## 数据结构

### 案例基本信息 (CaseBasicInfo)

```typescript
{
  id: string;
  title: string;
  detailUrl: string;
  university: string;
  major: string;
  studentBackground: string;
  gpa?: number;
  admissionResult: 'offer' | 'reject' | 'waitlist';
  admissionYear: string;
}
```

### 案例详细信息 (CaseDetailInfo)

```typescript
{
  // 基本信息 + 以下详细信息
  studentInfo: {
    university: string;
    major: string;
    degree: string;
    gpa: number;
    workExperience?: string;
  };
  
  testScores: {
    ielts?: number;
    toefl?: number;
    gre?: number;
    gmat?: number;
  };
  
  experiences: {
    workExperience?: string;
    internshipExperience?: string;
    researchExperience?: string;
    extracurricularActivities?: string;
    awardsHonors?: string;
  };
  
  applicationDetails: {
    applicationRound?: string;
    personalStatementHighlights?: string;
    recommendationLetters?: string;
    applicationTimeline?: string;
    interviewExperience?: string;
  };
  
  additionalInfo: {
    scholarshipInfo?: string;
    visaProcess?: string;
    preparationAdvice?: string;
  };
}
```

## 爬虫配置

### 基本配置

```typescript
{
  baseUrl: 'https://m.compassedu.hk/offer/0/1',
  maxRetries: 3,
  delayBetweenRequests: 3000,
  scrollDelay: 4000,
  pageTimeout: 120000,
  headless: false,
  enableResourceBlocking: false,
  maxCasesToScrape: 1000,
  maxScrollAttempts: 500
}
```

### 高级配置

- **智能滚动**: 自动检测页面变化，智能停止滚动
- **错误重试**: 支持网络错误和页面加载失败的重试机制
- **资源拦截**: 可选择性拦截图片、CSS等资源以提高速度
- **进度监控**: 实时监控爬取进度和预估剩余时间

## 数据质量

### 自动标签生成

系统会根据案例内容自动生成标签：

- **成绩标签**: 高GPA、中等GPA、低GPA、高雅思、高托福等
- **背景标签**: 有工作经验、有科研经历、有实习经历等
- **结果标签**: offer、reject、waitlist

### 数据质量评分

每个案例都有一个0-1的质量评分，基于：
- 信息完整度
- 数据准确性
- 内容丰富程度

## 性能优化

### 爬虫性能

- 智能滚动算法，避免无效滚动
- 并发控制，避免过度请求
- 资源拦截，减少不必要的网络请求
- 错误恢复，自动重试失败的请求

### 数据库性能

- 连接池管理，复用数据库连接
- 批量插入，提高写入效率
- 索引优化，加速查询性能
- 事务管理，保证数据一致性

## 监控和日志

### 日志系统

- 详细的爬取日志，记录每个步骤
- 错误日志，便于问题排查
- 性能日志，监控爬取效率

### 进度监控

- 实时进度显示
- 预估剩余时间
- 错误统计
- 成功率监控

## 故障排除

### 常见问题

1. **数据库连接失败**
   - 检查PostgreSQL服务是否启动
   - 验证连接参数是否正确
   - 确认数据库是否存在

2. **爬虫无法启动**
   - 检查Puppeteer是否正确安装
   - 验证Chrome/Chromium是否可用
   - 检查网络连接

3. **数据提取不完整**
   - 网站结构可能发生变化
   - 增加延迟时间
   - 检查选择器是否正确

### 调试模式

```bash
# 启用详细日志
DEBUG=case-scraper npm run case-scraper:test

# 显示浏览器进行调试
npm run case-scraper:test --show-browser
```

## 扩展开发

### 添加新的数据字段

1. 更新TypeScript类型定义
2. 修改数据库表结构
3. 更新爬虫提取逻辑
4. 更新API接口

### 自定义爬虫逻辑

继承`CaseScraper`类并重写相关方法：

```typescript
class CustomCaseScraper extends CaseScraper {
  protected async extractCaseDetails(page: Page, basicInfo: CaseBasicInfo): Promise<CaseDetailInfo> {
    // 自定义提取逻辑
    return super.extractCaseDetails(page, basicInfo);
  }
}
```

## 许可证

本项目遵循MIT许可证。

## 贡献

欢迎提交Issue和Pull Request来改进这个项目。

---

**注意**: 请遵守网站的robots.txt和使用条款，合理使用爬虫功能，避免对目标网站造成过大负担。