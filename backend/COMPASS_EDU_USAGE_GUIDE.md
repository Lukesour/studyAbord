# CompassEdu Enhanced Scraper 使用指南

## 快速开始

### 1. 环境准备

确保你已经安装了以下软件：
- Node.js 16+ 
- PostgreSQL 12+
- Chrome/Chromium 浏览器

### 2. 配置数据库

创建 `.env` 文件并配置数据库连接：

```env
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=studyabroad_cases
POSTGRES_USER=postgres
POSTGRES_PASSWORD=your_password
```

### 3. 验证设置

```bash
# 进入backend目录
cd backend

# 验证数据库连接和表结构
npm run verify:database
```

如果看到 "✅ 数据库设置验证成功！" 说明配置正确。

### 4. 运行测试

```bash
# 运行完整功能测试（推荐首次使用）
npm run test:compass-enhanced
```

### 5. 开始爬取

```bash
# 测试模式：显示浏览器，只爬取50个案例
npm run scraper:compass-enhanced:test

# 正式运行：无头模式，爬取1000个案例
npm run scraper:compass-enhanced:headless

# 显示浏览器运行（便于调试）
npm run scraper:compass-enhanced:show
```

## 详细使用说明

### 命令行选项

| 命令 | 说明 | 适用场景 |
|------|------|----------|
| `npm run verify:database` | 验证数据库设置 | 初次配置 |
| `npm run test:compass-enhanced` | 完整功能测试 | 验证功能 |
| `npm run scraper:compass-enhanced:test` | 测试模式爬取 | 调试和验证 |
| `npm run scraper:compass-enhanced:show` | 显示浏览器爬取 | 调试问题 |
| `npm run scraper:compass-enhanced:headless` | 无头模式爬取 | 正式运行 |
| `npm run scraper:compass-enhanced` | 默认配置爬取 | 一般使用 |

### 自定义参数

```bash
# 限制最大案例数
npm run scraper:compass-enhanced -- --max-cases=500

# 调整滚动延迟（毫秒）
npm run scraper:compass-enhanced -- --scroll-delay=5000

# 设置最大滚动尝试次数
npm run scraper:compass-enhanced -- --max-scroll-attempts=200

# 组合使用
npm run scraper:compass-enhanced -- --show-browser --max-cases=100 --scroll-delay=3000
```

## 监控爬取进度

### 实时进度显示

爬虫运行时会每10秒显示进度：

```
爬取进度: {
  status: 'scraping_details',      // 当前状态
  totalFound: 150,                 // 发现的总案例数
  processed: 45,                   // 已处理的案例数
  stored: 43,                      // 已存储的案例数
  errors: 2,                       // 错误数量
  duration: 180000                 // 运行时长（毫秒）
}
```

### 状态说明

- `initializing`: 初始化中
- `scraping_case_list`: 爬取案例列表
- `scraping_case_details`: 爬取案例详情
- `completed`: 完成
- `error`: 出错

## 数据查询

### 查看爬取结果

```sql
-- 查看大学统计
SELECT 
  u.name as university,
  COUNT(DISTINCT m.id) as major_count,
  COUNT(ac.id) as case_count
FROM universities u
LEFT JOIN majors m ON u.id = m.university_id
LEFT JOIN admission_cases ac ON m.id = ac.major_id
GROUP BY u.id, u.name
ORDER BY case_count DESC
LIMIT 10;

-- 查看最新爬取的案例
SELECT 
  u.name as university,
  m.name as major,
  ac.title,
  ac.student_name,
  ac.scraped_at
FROM admission_cases ac
JOIN universities u ON ac.university_id = u.id
JOIN majors m ON ac.major_id = m.id
ORDER BY ac.scraped_at DESC
LIMIT 10;

-- 查看案例的主要经历
SELECT 
  title,
  student_name,
  main_experiences
FROM admission_cases
WHERE main_experiences IS NOT NULL
  AND jsonb_array_length(main_experiences) > 0
LIMIT 5;
```

### 数据导出

```sql
-- 导出完整案例数据
COPY (
  SELECT 
    u.name as university,
    m.name as major,
    ac.title,
    ac.student_name,
    ac.admission_university,
    ac.admission_major,
    ac.graduation_university,
    ac.undergraduate_major,
    ac.basic_background,
    ac.main_experiences,
    ac.admission_year,
    ac.scraped_at
  FROM admission_cases ac
  JOIN universities u ON ac.university_id = u.id
  JOIN majors m ON ac.major_id = m.id
  ORDER BY u.name, m.name, ac.title
) TO '/tmp/compass_cases.csv' WITH CSV HEADER;
```

## 故障排除

### 常见问题及解决方案

#### 1. 数据库连接失败

**错误信息**: `PostgreSQL connection failed`

**解决方案**:
```bash
# 检查数据库是否运行
sudo systemctl status postgresql

# 验证连接配置
npm run verify:database

# 检查.env文件配置
cat .env
```

#### 2. 页面加载超时

**错误信息**: `Navigation timeout`

**解决方案**:
```bash
# 增加超时时间
npm run scraper:compass-enhanced -- --page-timeout=120000

# 检查网络连接
curl -I https://m.compassedu.hk/offer/0/1
```

#### 3. 案例提取失败

**错误信息**: `Failed to extract case details`

**解决方案**:
```bash
# 显示浏览器进行调试
npm run scraper:compass-enhanced:show

# 减少并发，增加延迟
npm run scraper:compass-enhanced -- --delay-between-requests=5000
```

#### 4. 滚动加载问题

**错误信息**: `No new cases loaded after scrolling`

**解决方案**:
```bash
# 调整滚动参数
npm run scraper:compass-enhanced -- --scroll-delay=5000 --max-scroll-attempts=50

# 检查页面是否有变化
npm run scraper:compass-enhanced:show
```

### 调试模式

```bash
# 启用详细日志
DEBUG=* npm run scraper:compass-enhanced:show

# 只爬取少量案例进行调试
npm run scraper:compass-enhanced -- --show-browser --max-cases=5

# 测试单个功能
npm run test:compass-enhanced
```

## 性能优化

### 推荐配置

```bash
# 高性能配置（适合服务器）
npm run scraper:compass-enhanced -- \
  --headless \
  --max-cases=2000 \
  --scroll-delay=2000 \
  --delay-between-requests=1500 \
  --max-scroll-attempts=300

# 稳定配置（适合网络不稳定环境）
npm run scraper:compass-enhanced -- \
  --show-browser \
  --max-cases=500 \
  --scroll-delay=5000 \
  --delay-between-requests=3000 \
  --max-scroll-attempts=100
```

### 系统资源监控

```bash
# 监控内存使用
watch -n 5 'ps aux | grep node'

# 监控数据库连接
psql -d studyabroad_cases -c "SELECT count(*) FROM pg_stat_activity;"
```

## 数据维护

### 清理重复数据

```sql
-- 查找重复案例
SELECT case_url, COUNT(*) 
FROM admission_cases 
GROUP BY case_url 
HAVING COUNT(*) > 1;

-- 删除重复案例（保留最新的）
DELETE FROM admission_cases 
WHERE id NOT IN (
  SELECT DISTINCT ON (case_url) id 
  FROM admission_cases 
  ORDER BY case_url, scraped_at DESC
);
```

### 数据备份

```bash
# 备份数据库
pg_dump studyabroad_cases > compass_backup_$(date +%Y%m%d).sql

# 恢复数据库
psql studyabroad_cases < compass_backup_20250103.sql
```

## 扩展开发

### 添加新字段

1. 修改数据库表结构：
```sql
ALTER TABLE admission_cases ADD COLUMN new_field TEXT;
```

2. 更新TypeScript接口：
```typescript
interface CaseDetailInfo {
  // ... 现有字段
  newField: string;
}
```

3. 修改提取逻辑：
```typescript
// 在extractCaseDetails方法中添加
result.newField = findTextByKeywords(['新字段关键词']);
```

### 支持其他网站

1. 创建新的爬虫类：
```typescript
export class NewSiteScraper extends CompassEduEnhancedScraper {
  // 重写特定方法
}
```

2. 适配页面结构和数据提取逻辑

## 技术支持

如果遇到问题，请：

1. 查看日志文件
2. 运行诊断命令
3. 检查网络连接
4. 验证数据库配置
5. 提交Issue并附上详细错误信息

## 更新日志

### v1.0.0
- 初始版本发布
- 支持CompassEdu完整案例爬取
- 实现三级层次结构存储
- 完整的监控和错误处理