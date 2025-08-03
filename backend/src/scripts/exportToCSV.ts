import { query, initPostgresPool, closePostgresPool } from '../database/postgres-connection';
import * as fs from 'fs';
import * as path from 'path';
import { logger } from '../utils/logger';

interface ExportOptions {
  outputDir?: string;
  tables?: string[];
  includeHeaders?: boolean;
}

/**
 * 将查询结果转换为CSV格式
 */
function convertToCSV(data: any[], headers: string[]): string {
  const csvRows: string[] = [];
  
  // 添加表头
  csvRows.push(headers.map(header => `"${header}"`).join(','));
  
  // 添加数据行
  for (const row of data) {
    const values = headers.map(header => {
      let value = row[header];
      
      // 处理null/undefined值
      if (value === null || value === undefined) {
        return '""';
      }
      
      // 处理JSON对象
      if (typeof value === 'object') {
        value = JSON.stringify(value);
      }
      
      // 处理字符串中的引号和换行符
      value = String(value).replace(/"/g, '""');
      
      return `"${value}"`;
    });
    
    csvRows.push(values.join(','));
  }
  
  return csvRows.join('\n');
}

/**
 * 导出单个表的数据
 */
async function exportTable(tableName: string, outputDir: string): Promise<void> {
  try {
    logger.info(`开始导出表: ${tableName}`, undefined, 'EXPORT');
    
    // 查询表数据
    const result = await query(`SELECT * FROM ${tableName} ORDER BY id`);
    
    if (result.rows.length === 0) {
      logger.warn(`表 ${tableName} 没有数据`, undefined, 'EXPORT');
      return;
    }
    
    // 获取列名
    const headers = Object.keys(result.rows[0]);
    
    // 转换为CSV
    const csvContent = convertToCSV(result.rows, headers);
    
    // 写入文件
    const fileName = `${tableName}.csv`;
    const filePath = path.join(outputDir, fileName);
    
    fs.writeFileSync(filePath, csvContent, 'utf8');
    
    logger.info(`表 ${tableName} 导出完成`, {
      fileName,
      rowCount: result.rows.length,
      filePath
    }, 'EXPORT');
    
  } catch (error) {
    logger.error(`导出表 ${tableName} 失败`, { error }, 'EXPORT');
    throw error;
  }
}

/**
 * 导出所有表的数据
 */
async function exportAllTables(options: ExportOptions = {}): Promise<void> {
  const {
    outputDir = path.join(process.cwd(), 'exported_data'),
    tables = ['universities', 'majors', 'admission_cases', 'case_tags', 'scraping_tasks']
  } = options;
  
  try {
    // 确保输出目录存在
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }
    
    logger.info('开始导出PostgreSQL数据到CSV', {
      outputDir,
      tables
    }, 'EXPORT');
    
    // 初始化数据库连接
    initPostgresPool();
    
    const exportSummary: any = {
      exportTime: new Date().toISOString(),
      outputDirectory: outputDir,
      tables: {},
      totalRows: 0
    };
    
    // 导出每个表
    for (const tableName of tables) {
      try {
        const startTime = Date.now();
        
        // 获取表的行数
        const countResult = await query(`SELECT COUNT(*) as count FROM ${tableName}`);
        const rowCount = parseInt(countResult.rows[0].count);
        
        if (rowCount > 0) {
          await exportTable(tableName, outputDir);
          
          exportSummary.tables[tableName] = {
            rowCount,
            fileName: `${tableName}.csv`,
            exportTime: Date.now() - startTime
          };
          
          exportSummary.totalRows += rowCount;
        } else {
          exportSummary.tables[tableName] = {
            rowCount: 0,
            fileName: null,
            note: '表为空，未生成CSV文件'
          };
        }
        
      } catch (error) {
        logger.error(`导出表 ${tableName} 时出错`, { error }, 'EXPORT');
        exportSummary.tables[tableName] = {
          error: error instanceof Error ? error.message : String(error)
        };
      }
    }
    
    // 生成导出摘要文件
    const summaryPath = path.join(outputDir, 'export_summary.json');
    fs.writeFileSync(summaryPath, JSON.stringify(exportSummary, null, 2), 'utf8');
    
    logger.info('数据导出完成', exportSummary, 'EXPORT');
    
    console.log('\n=== 数据导出完成 ===');
    console.log(`输出目录: ${outputDir}`);
    console.log(`总行数: ${exportSummary.totalRows}`);
    console.log('\n导出的表:');
    
    for (const [tableName, info] of Object.entries(exportSummary.tables)) {
      const tableInfo = info as any;
      if (tableInfo.fileName) {
        console.log(`  ✓ ${tableName}: ${tableInfo.rowCount} 行 -> ${tableInfo.fileName}`);
      } else if (tableInfo.rowCount === 0) {
        console.log(`  - ${tableName}: 表为空`);
      } else if (tableInfo.error) {
        console.log(`  ✗ ${tableName}: 导出失败 - ${tableInfo.error}`);
      }
    }
    
    console.log(`\n详细信息请查看: ${summaryPath}`);
    
  } catch (error) {
    logger.error('数据导出失败', { error }, 'EXPORT');
    throw error;
  } finally {
    await closePostgresPool();
  }
}

/**
 * 导出特定查询的结果
 */
async function exportCustomQuery(
  queryText: string, 
  fileName: string, 
  outputDir: string = path.join(process.cwd(), 'exported_data')
): Promise<void> {
  try {
    logger.info('开始执行自定义查询导出', { queryText, fileName }, 'EXPORT');
    
    // 确保输出目录存在
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }
    
    // 初始化数据库连接
    initPostgresPool();
    
    // 执行查询
    const result = await query(queryText);
    
    if (result.rows.length === 0) {
      logger.warn('查询结果为空', undefined, 'EXPORT');
      return;
    }
    
    // 获取列名
    const headers = Object.keys(result.rows[0]);
    
    // 转换为CSV
    const csvContent = convertToCSV(result.rows, headers);
    
    // 写入文件
    const filePath = path.join(outputDir, fileName);
    fs.writeFileSync(filePath, csvContent, 'utf8');
    
    logger.info('自定义查询导出完成', {
      fileName,
      rowCount: result.rows.length,
      filePath
    }, 'EXPORT');
    
    console.log(`\n自定义查询导出完成:`);
    console.log(`文件: ${filePath}`);
    console.log(`行数: ${result.rows.length}`);
    
  } catch (error) {
    logger.error('自定义查询导出失败', { error }, 'EXPORT');
    throw error;
  } finally {
    await closePostgresPool();
  }
}

// 命令行参数处理
async function main() {
  const args = process.argv.slice(2);
  
  try {
    if (args.includes('--help') || args.includes('-h')) {
      console.log(`
PostgreSQL数据导出工具

用法:
  npm run export:csv                    # 导出所有表
  npm run export:csv -- --tables=table1,table2  # 导出指定表
  npm run export:csv -- --output=./data # 指定输出目录
  npm run export:csv -- --query="SELECT * FROM universities" --file=universities_custom.csv  # 自定义查询

选项:
  --tables=table1,table2    指定要导出的表（逗号分隔）
  --output=directory        指定输出目录
  --query="SQL"            自定义SQL查询
  --file=filename.csv      自定义查询的输出文件名
  --help, -h               显示帮助信息
      `);
      return;
    }
    
    // 解析命令行参数
    const outputDir = args.find(arg => arg.startsWith('--output='))?.split('=')[1];
    const tablesArg = args.find(arg => arg.startsWith('--tables='))?.split('=')[1];
    const customQuery = args.find(arg => arg.startsWith('--query='))?.split('=')[1];
    const customFile = args.find(arg => arg.startsWith('--file='))?.split('=')[1];
    
    if (customQuery) {
      // 执行自定义查询导出
      const fileName = customFile || 'custom_query_result.csv';
      await exportCustomQuery(customQuery, fileName, outputDir);
    } else {
      // 导出表数据
      const tables = tablesArg ? tablesArg.split(',') : undefined;
      await exportAllTables({
        outputDir,
        tables
      });
    }
    
  } catch (error) {
    console.error('导出失败:', error);
    process.exit(1);
  }
}

// 如果直接运行此脚本
if (require.main === module) {
  main();
}

export { exportAllTables, exportTable, exportCustomQuery };