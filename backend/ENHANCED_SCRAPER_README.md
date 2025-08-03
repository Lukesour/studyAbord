# 增强版CompassEdu爬虫系统

## 概述

这是一个全新设计的CompassEdu专业信息爬虫系统，专门针对 https://m.compassedu.hk/major/0/1 网站进行优化，能够全面、准确地爬取各大学专业的详细信息。

## 主要特性

### 🚀 技术改进
- **无限滚动支持**: 专门优化的无限滚动算法，支持获取所有动态加载的专业
- **智能动态加载**: 支持无限滚动和动态内容加载，最多可滚动1000次
- **多策略数据提取**: 使用多种选择器策略确保数据提取的准确性
- **移动端优化**: 模拟移动设备访问，获得更好的兼容性
- **增强错误处理**: 完善的重试机制和错误恢复
- **实时进度监控**: 详细的爬取进度和状态反馈
- **多轮滚动备份**: 结合无限滚动和多轮滚动，确保获取最多的专业信息

### 📊 数据结构优化
- **按学校分组存储**: 每个大学作为一个集合，专业作为文档存储
- **完整信息提取**: 支持项目简介、申请要求、课程设置、语言要求等全面信息
- **智能数据清洗**: 自动处理和验证爬取的数据
- **统计信息生成**: 自动生成大学和专业的统计信息

### 🎯 爬取内容
每个专业包含以下详细信息：
- **基本信息**: 专业名称、大学、排名、位置等
- **项目信息**: 入学时间、项目学费、平均绩点、项目时长、项目规模等
- **申请要求**: 学术要求、语言要求(TOEFL/IELTS/GRE/GMAT)、申请时间等
- **课程设置**: 核心课程、选修课程、细分方向、实践环节等
- **其他信息**: 项目描述、就业前景、申请建议等

## 安装和配置

### 环境要求
- Node.js 16+
- MongoDB 4.4+
- TypeScript

### 安装依赖
```bash
cd backend
npm install
```

### 环境配置
在 `.env` 文件中配置：
```env
MONGODB_URI=mongodb://localhost:27017/studyabroad
NODE_ENV=development
```

## 使用方法

### 1. 通过API使用

#### 启动爬虫任务
```bash
POST /api/enhanced-scraper/start
Content-Type: application/json

{
  "headless": false,
  "maxRetries": 3,
  "delayBetweenRequests": 3000,
  "scrollDelay": 2000,
  "enableResourceBlocking": false
}
```

#### 查看爬取进度
```bash
GET /api/enhanced-scraper/progress
```

#### 停止爬虫任务
```bash
POST /api/enhanced-scraper/stop
```

#### 获取大学列表
```bash
GET /api/enhanced-scraper/universities?page=1&limit=20&country=美国&sortBy=majorCount
```

#### 获取特定大学的专业
```bash
GET /api/enhanced-scraper/universities/{universityId}/majors?page=1&limit=20&category=商科
```

#### 获取统计信息
```bash
GET /api/enhanced-scraper/statistics
```

### 2. 通过命令行使用

#### 运行完整爬取测试
```bash
npm run scraper:enhanced-v2
```

#### 测试单个专业页面
```bash
npm run scraper:enhanced-v2:single
```

#### 测试无限滚动功能
```bash
npm run test:infinite-scroll
```

### 3. 编程方式使用

```typescript
import { EnhancedCompassScraper } from './src/utils/enhancedCompassScraper';
import { universityDataService } from './src/services/universityDataService';

// 创建爬虫实例
const scraper = new EnhancedCompassScraper({
  headless: false,
  maxRetries: 3,
  delayBetweenRequests: 3000,
  scrollDelay: 2000,
  enableResourceBlocking: false  // 确保网站能正常加载更多专业
});

// 执行爬取
const result = await scraper.scrapeAllMajors();

// 保存数据
if (result.success && result.data) {
  const saveResult = await universityDataService.saveMajorsBatch(result.data);
  console.log(`保存了 ${saveResult.successCount} 个专业到 ${saveResult.universities.length} 所大学`);
}
```

## 数据存储结构

### University集合
```javascript
{
  universityId: "massachusetts_institute_of_technology",
  info: {
    name: "麻省理工学院",
    englishName: "Massachusetts Institute of Technology",
    logo: "https://...",
    location: {
      country: "United States",
      city: "马萨诸塞州"
    },
    ranking: {
      qs: 1,
      times: 5,
      usNews: 2
    }
  },
  majors: ["ObjectId1", "ObjectId2", ...],
  stats: {
    totalMajors: 15,
    majorsByCategory: {
      "工科": 8,
      "商科": 4,
      "理科": 3
    },
    popularMajors: ["计算机", "金融", "机械工程"]
  },
  metadata: {
    lastScrapedAt: "2025-08-02T10:00:00Z",
    totalMajorsScraped: 15,
    scrapingSource: "compassedu",
    scrapingVersion: "2.0"
  }
}
```

### Major集合
```javascript
{
  id: "65569",
  title: "金融硕士",
  university: "麻省理工学院",
  detailUrl: "https://m.compassedu.hk/majr/65569",
  projectInfo: {
    direction: "金融工程",
    category: "STEM",
    admissionTime: "秋季",
    duration: "18个月",
    tuition: "$85,000",
    programSize: 120,
    averageGPA: 3.8
  },
  applicationRequirements: {
    academicRequirements: "本科学位，数学背景",
    languageRequirements: [
      {
        type: "TOEFL",
        required: true,
        minScore: "100"
      },
      {
        type: "IELTS", 
        required: true,
        minScore: "7.0"
      }
    ],
    applicationDeadlines: "1月15日"
  },
  curriculum: {
    coreSubjects: ["金融理论", "投资分析", "风险管理"],
    specializations: ["量化金融", "企业金融"],
    description: "..."
  },
  metadata: {
    scrapedAt: "2025-08-02T10:00:00Z",
    sourceUrl: "https://m.compassedu.hk/majr/65569",
    extractionMethod: "enhanced_scraper_v2"
  }
}
```

## 配置选项

### 爬虫配置
```typescript
interface ScrapingConfig {
  baseUrl: string;           // 起始URL
  maxRetries: number;        // 最大重试次数
  delayBetweenRequests: number; // 请求间延迟(ms)
  scrollDelay: number;       // 滚动延迟(ms)
  pageTimeout: number;       // 页面超时(ms)
  userAgent?: string;        // 用户代理
  headless: boolean;         // 是否无头模式
  enableResourceBlocking?: boolean; // 是否启用资源拦截，默认false
}
```

### 默认配置
```typescript
{
  baseUrl: 'https://m.compassedu.hk/major/0/1',
  maxRetries: 3,
  delayBetweenRequests: 3000,
  scrollDelay: 4000,        // 增加滚动延迟
  pageTimeout: 120000,      // 增加页面超时时间
  headless: false,
  enableResourceBlocking: false, // 默认不启用资源拦截，确保网站正常加载
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_7_1 like Mac OS X) AppleWebKit/605.1.15'
}
```

## 监控和调试

### 进度监控
爬虫提供实时进度信息：
```typescript
{
  totalMajors: 500,
  scrapedMajors: 150,
  currentMajor: "计算机科学硕士",
  status: "scraping_details",
  errors: ["专业A: 网络超时", "专业B: 解析失败"]
}
```

### 日志级别
- `INFO`: 基本操作信息
- `DEBUG`: 详细调试信息  
- `WARN`: 警告信息
- `ERROR`: 错误信息

### 调试模式
设置 `headless: false` 可以观察浏览器操作过程，便于调试。

## 性能优化

### 资源拦截（可选）
当启用 `enableResourceBlocking: true` 时，会自动拦截不必要的资源：
- 图片文件
- CSS样式表
- 字体文件
- 广告和追踪脚本

**注意**：默认情况下资源拦截是禁用的（`enableResourceBlocking: false`），以确保网站能够正常加载更多专业列表。如果需要提高爬取速度，可以启用此选项，但可能会影响某些动态加载功能。

### 智能等待
- 等待DOM加载完成
- 等待异步内容加载
- 智能检测页面变化

### 批量处理
- 批量保存数据到数据库
- 事务处理确保数据一致性
- 自动统计信息更新

## 错误处理

### 重试机制
- 网络请求失败自动重试
- 页面加载超时重试
- 数据提取失败跳过并记录

### 错误恢复
- 浏览器崩溃自动重启
- 数据库连接断开重连
- 部分失败不影响整体进度

### 错误日志
详细记录所有错误信息，便于问题排查和系统优化。

## 数据质量保证

### 数据验证
- 必填字段检查
- 数据格式验证
- 重复数据检测

### 数据清洗
- 去除多余空白字符
- 统一数据格式
- 处理特殊字符

### 质量评分
为每个大学的数据生成质量评分：
- 完整性评分 (0-100)
- 准确性评分 (0-100)  
- 新鲜度评分 (0-100)

## 扩展性

### 新增字段
可以轻松扩展爬取更多字段，只需修改数据提取逻辑。

### 多源支持
架构支持扩展到其他留学信息网站。

### API扩展
可以根据需要添加更多API端点。

## 注意事项

1. **合规使用**: 请遵守网站的robots.txt和使用条款
2. **频率控制**: 建议设置合理的请求延迟，避免对目标网站造成压力
3. **数据更新**: 定期运行爬虫以保持数据的时效性
4. **错误监控**: 关注错误日志，及时处理异常情况
5. **资源管理**: 确保有足够的内存和存储空间

## 故障排除

### 常见问题

1. **页面加载失败**
   - 检查网络连接
   - 增加页面超时时间
   - 检查目标网站是否可访问

2. **数据提取不完整**
   - 增加滚动延迟时间
   - 检查页面结构是否发生变化
   - 启用调试模式观察页面加载过程

3. **数据库保存失败**
   - 检查MongoDB连接
   - 确认数据格式正确
   - 检查磁盘空间

4. **内存不足**
   - 减少并发数量
   - 增加系统内存
   - 优化数据处理逻辑

## 更新日志

### v2.1.1 (2025-08-03)
- **修复资源拦截问题**: 默认禁用资源拦截（`enableResourceBlocking: false`），确保网站能正常加载更多专业列表
- **新增配置选项**: 添加 `enableResourceBlocking` 配置选项，用户可根据需要选择是否启用资源拦截
- **优化网站兼容性**: 允许加载所有资源（CSS、JS、图片等），确保网站的动态加载功能正常工作
- **改进文档**: 更新配置说明和使用示例

### v2.1.0 (2025-08-03)
- **新增无限滚动功能**: 专门针对动态加载优化，支持最多1000次滚动
- **增强滚动策略**: 多种滚动策略组合，确保获取所有专业
- **优化等待时间**: 动态调整等待时间，适应不同的网络环境
- **改进检测逻辑**: 更准确的内容变化检测，减少误判
- **增加测试脚本**: 专门的无限滚动测试脚本

### v2.0.0 (2025-08-02)
- 全新的增强版爬虫架构
- 按学校分组的数据存储结构
- 智能动态内容加载
- 完善的错误处理和重试机制
- 实时进度监控
- 移动端优化
- 多策略数据提取
- 自动统计信息生成

## 技术支持

如有问题或建议，请联系开发团队或提交Issue。