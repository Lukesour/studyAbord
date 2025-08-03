# CompassEdu Enhanced Case Scraper

## 概述

这是一个专门为 CompassEdu (https://m.compassedu.hk/offer/0/1) 网站设计的增强型案例爬虫，能够全面爬取留学申请案例的详细信息，并按照学校->专业->案例的三级层次结构存储到PostgreSQL数据库中。

## 功能特点

### 🎯 核心功能
- **智能案例列表爬取**: 自动处理无限滚动加载，获取所有可用案例
- **详细信息提取**: 从每个案例详情页提取完整的录取信息和经历
- **层次化存储**: 按照大学->专业->案例的三级结构存储数据
- **数据完整性**: 确保数据的完整性和一致性

### 📊 提取的数据字段

#### 录取详情
- 学生姓名
- 录取学校
- 录取专业  
- 毕业学校
- 本科专业
- 基本背景

#### 主要经历
- 工作经历
- 实习经历
- 研究项目
- 竞赛获奖
- 学术成果
- 其他相关经历

### 🗄️ 数据库结构

```sql
-- 大学表 (一级结构)
universities
├── id (主键)
├── name (大学名称)
├── name_en (英文名称)
├── country (国家)
└── ...

-- 专业表 (二级结构)  
majors
├── id (主键)
├── university_id (外键 -> universities.id)
├── name (专业名称)
├── degree_type (学位类型)
└── ...

-- 案例表 (三级结构)
admission_cases
├── id (主键)
├── university_id (外键 -> universities.id)
├── major_id (外键 -> majors.id)
├── student_name (学生姓名)
├── admission_university (录取学校)
├── admission_major (录取专业)
├── graduation_university (毕业学校)
├── undergraduate_major (本科专业)
├── basic_background (基本背景)
├── main_experiences (主要经历 JSON)
└── ...
```

## 安装和配置

### 1. 环境要求
- Node.js 16+
- PostgreSQL 12+
- Chrome/Chromium (用于Puppeteer)

### 2. 数据库配置
在 `.env` 文件中配置PostgreSQL连接信息：

```env
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=studyabroad_cases
POSTGRES_USER=postgres
POSTGRES_PASSWORD=your_password
```

### 3. 安装依赖
```bash
cd backend
npm install
```

## 使用方法

### 快速开始

```bash
# 测试爬虫功能 (推荐首次使用)
npm run test:compass-enhanced

# 运行爬虫 (显示浏览器，限制50个案例)
npm run scraper:compass-enhanced:test

# 正式运行 (无头模式)
npm run scraper:compass-enhanced:headless

# 显示浏览器运行
npm run scraper:compass-enhanced:show
```

### 高级配置

```bash
# 自定义最大案例数
npm run scraper:compass-enhanced -- --max-cases=500

# 调整滚动延迟 (毫秒)
npm run scraper:compass-enhanced -- --scroll-delay=5000

# 设置最大滚动尝试次数
npm run scraper:compass-enhanced -- --max-scroll-attempts=200

# 组合参数
npm run scraper:compass-enhanced -- --show-browser --max-cases=100 --scroll-delay=3000
```

## 爬虫工作流程

### 1. 初始化阶段
- 启动Puppeteer浏览器
- 连接PostgreSQL数据库
- 初始化数据表结构

### 2. 案例列表爬取
- 访问案例列表页面
- 处理无限滚动加载
- 提取所有案例的基本信息和详情页链接

### 3. 详情页爬取
- 逐个访问案例详情页
- 提取完整的录取信息和经历
- 解析和清理数据

### 4. 数据存储
- 按照层次结构存储数据
- 自动创建大学和专业记录
- 关联案例到对应的大学和专业

## 监控和日志

### 进度监控
爬虫运行时会每10秒输出一次进度信息：
```
爬取进度: {
  status: 'scraping_details',
  totalFound: 150,
  processed: 45,
  stored: 43,
  errors: 2,
  duration: 180000
}
```

### 日志级别
- `INFO`: 正常运行信息
- `WARN`: 警告信息
- `ERROR`: 错误信息

### 错误处理
- 自动重试机制
- 详细错误日志
- 优雅的错误恢复

## 数据质量保证

### 去重机制
- 基于案例URL去重
- 避免重复存储相同案例

### 数据验证
- 必填字段验证
- 数据格式检查
- 关联完整性验证

### 数据清理
- 自动清理HTML标签
- 标准化文本格式
- 提取结构化信息

## 性能优化

### 爬取策略
- 智能滚动检测
- 自适应延迟调整
- 资源加载优化

### 数据库优化
- 批量插入操作
- 索引优化
- 事务管理

### 内存管理
- 及时释放页面资源
- 控制并发数量
- 垃圾回收优化

## 故障排除

### 常见问题

#### 1. 数据库连接失败
```bash
# 检查数据库配置
npm run test:compass-enhanced
```

#### 2. 页面加载超时
```bash
# 增加页面超时时间
npm run scraper:compass-enhanced -- --page-timeout=120000
```

#### 3. 案例提取失败
```bash
# 显示浏览器调试
npm run scraper:compass-enhanced:show
```

#### 4. 滚动加载问题
```bash
# 调整滚动参数
npm run scraper:compass-enhanced -- --scroll-delay=5000 --max-scroll-attempts=50
```

### 调试模式
```bash
# 启用详细日志
DEBUG=* npm run scraper:compass-enhanced:show

# 只爬取少量案例进行调试
npm run scraper:compass-enhanced -- --show-browser --max-cases=5
```

## API接口

### 查询层次结构数据

```sql
-- 查询所有大学及其专业和案例数量
SELECT 
  u.name as university,
  COUNT(DISTINCT m.id) as major_count,
  COUNT(ac.id) as case_count
FROM universities u
LEFT JOIN majors m ON u.id = m.university_id
LEFT JOIN admission_cases ac ON m.id = ac.major_id
GROUP BY u.id, u.name
ORDER BY case_count DESC;

-- 查询特定大学的所有专业和案例
SELECT 
  u.name as university,
  m.name as major,
  ac.title,
  ac.student_name,
  ac.basic_background
FROM universities u
JOIN majors m ON u.id = m.university_id
JOIN admission_cases ac ON m.id = ac.major_id
WHERE u.name = '香港城市大学'
ORDER BY m.name, ac.title;

-- 查询案例的主要经历
SELECT 
  title,
  student_name,
  main_experiences
FROM admission_cases
WHERE main_experiences IS NOT NULL
LIMIT 10;
```

## 扩展开发

### 添加新的数据字段
1. 修改数据库表结构
2. 更新TypeScript接口定义
3. 修改数据提取逻辑
4. 更新存储逻辑

### 支持其他网站
1. 继承基础爬虫类
2. 实现特定的页面解析逻辑
3. 适配数据存储格式

## 许可证

MIT License

## 贡献

欢迎提交Issue和Pull Request来改进这个爬虫。

## 更新日志

### v1.0.0 (2025-01-XX)
- 初始版本发布
- 支持CompassEdu案例爬取
- 实现三级层次结构存储
- 完整的错误处理和监控