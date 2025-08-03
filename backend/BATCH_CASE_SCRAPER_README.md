# 批量案例爬虫系统

## 概述

批量案例爬虫系统是一个专门为 CompassEdu 网站设计的增量爬取解决方案，支持分批处理和实时数据库保存。

## 主要特性

### ✨ 核心功能
- **真正增量爬取**: 先爬取当前页面案例，处理保存后再加载更多
- **分批处理**: 每20个案例为一批进行处理和保存
- **即时保存**: 每批处理完成后立即保存到PostgreSQL数据库
- **无限制爬取**: 移除最大案例数限制，持续爬取直到所有案例完成
- **三级关联存储**: 学校 → 专业 → 案例的层级化数据结构
- **实时进度监控**: 详细的批次和案例级别进度跟踪

### 🛡️ 稳定性保障
- **错误恢复**: 单个案例失败不影响整批处理
- **重试机制**: 网络请求失败自动重试
- **资源管理**: 合理的延迟和资源释放
- **数据完整性**: 事务性数据库操作确保数据一致性

## 系统架构

```
BatchCaseScraper (批量爬虫引擎)
├── BatchCaseDataService (批量数据服务)
│   ├── 分批保存逻辑
│   ├── 数据库事务管理
│   └── 三级关联处理
├── 进度监控系统
├── 错误处理机制
└── 资源管理
```

## 数据库结构

### 三级关联设计
```sql
universities (大学表)
├── id (主键)
├── name (大学名称)
├── country (国家)
└── ...

majors (专业表)
├── id (主键)
├── university_id (外键 → universities.id)
├── name (专业名称)
├── degree_type (学位类型)
└── ...

admission_cases (案例表)
├── id (主键)
├── university_id (外键 → universities.id)
├── major_id (外键 → majors.id)
├── student_name (学生姓名)
├── basic_background (基本背景)
├── main_experiences (主要经历, JSONB)
└── ...
```

## 使用方法

### 1. 快速开始

```bash
# 测试模式 (处理前100个案例，显示浏览器)
npm run batch-scraper:test

# 正常运行 (显示浏览器)
npm run batch-scraper:run

# 无头模式运行
npm run batch-scraper:headless

# 完整爬取 (所有案例)
npm run batch-scraper:full
```

### 2. 高级配置

```bash
# 自定义批次大小
npx ts-node src/scripts/runBatchCaseScraper.ts --batch-size=30

# 调整延迟时间
npx ts-node src/scripts/runBatchCaseScraper.ts --delay=5000

# 不保存到数据库，仅输出文件
npx ts-node src/scripts/runBatchCaseScraper.ts --no-db

# 限制滚动次数
npx ts-node src/scripts/runBatchCaseScraper.ts --max-scrolls=300
```

### 3. 命令行选项

| 选项 | 说明 | 默认值 |
|------|------|--------|
| `--headless` | 无头模式运行 | true |
| `--show-browser` | 显示浏览器窗口 | false |
| `--batch-size=N` | 每批处理的案例数 | 20 |
| `--delay=N` | 请求间延迟(毫秒) | 3000 |
| `--test` | 测试模式(限制100个案例) | false |
| `--no-db` | 不保存到数据库 | false |
| `--max-scrolls=N` | 最大滚动次数 | 500 |

## 工作流程

### 1. 初始化阶段
```
1. 初始化浏览器和数据库连接
2. 创建批量数据服务实例
3. 设置进度监控
```

### 2. 增量爬取阶段
```
While 还有案例可爬取:
  1. 提取当前页面可见的案例列表
  2. 过滤掉已处理的案例（去重）
  3. 取前20个新案例进行处理
  4. 逐个访问案例详情页面
  5. 提取详细信息
  6. 批量保存到数据库
  7. 尝试加载更多案例
  8. 执行批次间延迟
```

### 4. 完成阶段
```
1. 生成最终统计报告
2. 保存结果到文件
3. 清理资源
```

## 数据提取内容

### 基本信息
- 案例标题和URL
- 录取大学和专业
- 学生背景信息

### 详细信息
- 学生姓名 (匿名化)
- 本科院校和专业
- GPA和语言成绩
- 工作/实习经历
- 研究项目和论文
- 获奖情况
- 申请时间线

### 元数据
- 爬取时间戳
- 数据质量评分
- 处理状态

## 监控和日志

### 实时进度显示
```
📈 总体进度: 45/200 案例
   当前批次: 3/10 (20 个案例)
   状态: scraping_batches
   已运行: 15 分钟
   当前处理: 香港大学计算机科学硕士offer一枚
   上批结果: 成功 18, 失败 2, 耗时 45000ms
   预计剩余: 25 分钟
```

### 日志级别
- **INFO**: 批次进度和重要状态变化
- **DEBUG**: 详细的案例处理信息
- **WARN**: 非致命错误和警告
- **ERROR**: 严重错误和失败案例

## 输出文件

### 主要结果文件
```json
{
  "metadata": {
    "scrapedAt": "2025-08-03T10:30:00.000Z",
    "totalCases": 150,
    "failedCases": 5,
    "duration": 1800000,
    "batchSize": 20,
    "statistics": {...}
  },
  "cases": [...],
  "failedUrls": [...]
}
```

### 失败案例文件
```json
{
  "failedAt": "2025-08-03T10:30:00.000Z",
  "totalFailed": 5,
  "failedUrls": [
    "https://m.compassedu.hk/newst/12345",
    "https://m.compassedu.hk/newst/12346"
  ]
}
```

## 性能优化

### 批处理优势
- **内存效率**: 分批处理避免内存溢出
- **错误隔离**: 单批失败不影响其他批次
- **进度可见**: 实时了解处理进度
- **中断恢复**: 支持从中断点继续

### 性能指标
- **处理速度**: 通常 2-5 案例/分钟
- **成功率**: 95%+ (取决于网络状况)
- **内存使用**: < 500MB
- **数据库连接**: 复用连接池

## 故障排除

### 常见问题

#### 1. 数据库连接失败
```bash
# 检查数据库配置
npm run verify:database

# 检查环境变量
echo $POSTGRES_HOST $POSTGRES_DB $POSTGRES_USER
```

#### 2. 案例提取失败
- 检查网站结构是否变化
- 验证选择器是否有效
- 增加延迟时间

#### 3. 内存不足
- 减少批次大小
- 启用资源拦截
- 增加系统内存

#### 4. 网络超时
- 增加页面超时时间
- 减少并发请求
- 检查网络连接

### 调试模式
```bash
# 启用详细日志
DEBUG=* npm run batch-scraper:test

# 显示浏览器进行调试
npm run batch-scraper:test --show-browser

# 小批次测试
npx ts-node src/scripts/runBatchCaseScraper.ts --batch-size=5 --test
```

## 最佳实践

### 1. 生产环境运行
```bash
# 推荐配置
npm run batch-scraper:headless --batch-size=20 --delay=3000
```

### 2. 测试环境验证
```bash
# 先运行基础测试
npx ts-node src/scripts/testBatchCaseScraperBasic.ts

# 再运行小规模测试
npm run batch-scraper:test
```

### 3. 监控建议
- 定期检查进度日志
- 监控数据库存储空间
- 关注失败案例比例
- 验证数据质量

### 4. 维护建议
- 定期更新选择器
- 清理临时文件
- 备份重要数据
- 更新依赖包

## 技术栈

- **Node.js + TypeScript**: 核心运行环境
- **Puppeteer**: 浏览器自动化
- **PostgreSQL**: 数据存储
- **pg**: 数据库连接池
- **Winston**: 日志系统

## 版本历史

- **v1.0.0**: 初始版本，支持基本批量爬取
- **v1.1.0**: 添加三级关联数据结构
- **v1.2.0**: 优化错误处理和进度监控
- **v1.3.0**: 支持无限制持续爬取

## 许可证

本项目仅供学习和研究使用，请遵守相关网站的使用条款和robots.txt规定。