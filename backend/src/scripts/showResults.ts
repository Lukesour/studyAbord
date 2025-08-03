import fs from 'fs';
import path from 'path';

/**
 * 显示抓取结果的简化版本
 */
function showResults() {
  try {
    // 查找最新的结果文件
    const dataDir = path.join(__dirname, '../data/compassedu');
    const files = fs.readdirSync(dataDir);
    const jsonFiles = files.filter(f => f.startsWith('first-three-projects-') && f.endsWith('.json'));
    
    if (jsonFiles.length === 0) {
      console.log('❌ 没有找到抓取结果文件');
      return;
    }
    
    // 获取最新的文件
    const latestFile = jsonFiles.sort().reverse()[0];
    const filePath = path.join(dataDir, latestFile);
    
    console.log(`📁 读取文件: ${latestFile}`);
    console.log('='.repeat(80));
    
    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    
    console.log(`📊 抓取统计:`);
    console.log(`- 总抓取数量: ${data.totalScraped}`);
    console.log(`- 失败URL数量: ${data.failedUrls.length}`);
    console.log(`- 耗时: ${Math.round(data.duration / 1000)}秒`);
    console.log(`- 抓取时间: ${data.timestamp}`);
    
    if (data.failedUrls.length > 0) {
      console.log(`\n❌ 失败的URL:`);
      data.failedUrls.forEach((url: string, index: number) => {
        console.log(`${index + 1}. ${url}`);
      });
    }
    
    console.log(`\n📚 项目详情:`);
    console.log('='.repeat(80));
    
    data.projects.forEach((project: any, index: number) => {
      console.log(`\n🎓 项目 ${index + 1}: ${project.title}`);
      console.log('-'.repeat(60));
      
      // 基本信息
      console.log(`📍 基本信息:`);
      console.log(`   大学: ${project.university || '未知'}`);
      console.log(`   项目ID: ${project.id}`);
      console.log(`   详情页: ${project.detailUrl}`);
      
      // 项目信息 - 只显示有用的信息，过滤掉CSS等无用内容
      if (project.projectInfo && Object.keys(project.projectInfo).length > 0) {
        console.log(`\n📋 项目信息:`);
        
        // 过滤有用的项目信息
        const usefulFields = [
          'direction', 'category', 'admissionTime', 'duration', 
          'tuition', 'programSize', 'averageGPA', 'employmentRate', 'averageSalary'
        ];
        
        usefulFields.forEach(field => {
          const value = project.projectInfo[field];
          if (value && typeof value === 'string' && value.length < 200 && !value.includes('css') && !value.includes('webkit')) {
            console.log(`   ${getFieldName(field)}: ${value}`);
          }
        });
      }
      
      // 申请要求 - 简化显示
      if (project.applicationRequirements && Object.keys(project.applicationRequirements).length > 0) {
        console.log(`\n📝 申请要求:`);
        
        const req = project.applicationRequirements;
        if (req.academicRequirements && typeof req.academicRequirements === 'string' && req.academicRequirements.length < 500) {
          console.log(`   学术要求: ${req.academicRequirements.substring(0, 100)}...`);
        }
        if (req.languageRequirements && typeof req.languageRequirements === 'string' && req.languageRequirements.length < 500) {
          console.log(`   语言要求: ${req.languageRequirements.substring(0, 100)}...`);
        }
        if (req.applicationDeadlines && typeof req.applicationDeadlines === 'string' && req.applicationDeadlines.length < 100) {
          console.log(`   申请截止时间: ${req.applicationDeadlines}`);
        }
      }
      
      // 课程设置
      if (project.curriculum && Object.keys(project.curriculum).length > 0) {
        console.log(`\n📚 课程设置:`);
        
        const curr = project.curriculum;
        if (curr.description && typeof curr.description === 'string' && curr.description.length < 200) {
          console.log(`   课程描述: ${curr.description}`);
        }
        if (curr.specializations && Array.isArray(curr.specializations) && curr.specializations.length > 0) {
          console.log(`   细分方向: ${curr.specializations.join(', ')}`);
        }
        if (curr.coreSubjects && Array.isArray(curr.coreSubjects) && curr.coreSubjects.length > 0) {
          console.log(`   核心课程: ${curr.coreSubjects.join(', ')}`);
        }
      }
      
      // 元数据
      console.log(`\n🔍 爬取信息:`);
      console.log(`   爬取时间: ${project.metadata.scrapedAt}`);
      console.log(`   数据来源: ${project.metadata.sourceUrl}`);
      if (project.metadata.pageTextLength) {
        console.log(`   页面文本长度: ${project.metadata.pageTextLength} 字符`);
      }
    });
    
    // 数据质量分析
    console.log(`\n📊 数据质量分析:`);
    let completeProjects = 0;
    let hasProjectInfo = 0;
    let hasApplicationReq = 0;
    let hasCurriculum = 0;
    
    data.projects.forEach((project: any) => {
      let completeness = 0;
      if (project.projectInfo && Object.keys(project.projectInfo).length > 0) {
        hasProjectInfo++;
        completeness += 25;
      }
      if (project.applicationRequirements && Object.keys(project.applicationRequirements).length > 0) {
        hasApplicationReq++;
        completeness += 25;
      }
      if (project.curriculum && Object.keys(project.curriculum).length > 0) {
        hasCurriculum++;
        completeness += 25;
      }
      if (project.additionalInfo && Object.keys(project.additionalInfo).length > 0) {
        completeness += 25;
      }
      if (completeness >= 75) completeProjects++;
    });
    
    console.log(`- 数据完整项目: ${completeProjects}/${data.projects.length} (${Math.round(completeProjects/data.projects.length*100)}%)`);
    console.log(`- 包含项目信息: ${hasProjectInfo}/${data.projects.length} (${Math.round(hasProjectInfo/data.projects.length*100)}%)`);
    console.log(`- 包含申请要求: ${hasApplicationReq}/${data.projects.length} (${Math.round(hasApplicationReq/data.projects.length*100)}%)`);
    console.log(`- 包含课程设置: ${hasCurriculum}/${data.projects.length} (${Math.round(hasCurriculum/data.projects.length*100)}%)`);
    
    // 简化摘要
    console.log(`\n📋 项目摘要:`);
    console.log('='.repeat(60));
    data.projects.forEach((project: any, index: number) => {
      console.log(`${index + 1}. ${project.title}`);
      console.log(`   大学: ${project.university || '未知'}`);
      
      // 尝试从项目信息中提取有用数据
      const tuition = extractCleanValue(project.projectInfo?.tuition);
      const duration = extractCleanValue(project.projectInfo?.duration);
      const admissionTime = extractCleanValue(project.projectInfo?.admissionTime);
      
      if (tuition) console.log(`   学费: ${tuition}`);
      if (duration) console.log(`   时长: ${duration}`);
      if (admissionTime) console.log(`   入学: ${admissionTime}`);
      console.log(`   链接: ${project.detailUrl}`);
      console.log('');
    });
    
  } catch (error) {
    console.error('❌ 读取结果文件失败:', error);
  }
}

/**
 * 获取字段的中文名称
 */
function getFieldName(field: string): string {
  const fieldNames: { [key: string]: string } = {
    direction: '专业方向',
    category: '项目类别',
    admissionTime: '入学时间',
    duration: '项目时长',
    tuition: '项目学费',
    programSize: '项目规模',
    averageGPA: '平均GPA',
    employmentRate: '就业率',
    averageSalary: '平均薪资'
  };
  return fieldNames[field] || field;
}

/**
 * 提取干净的值，过滤掉CSS等无用内容
 */
function extractCleanValue(value: any): string | null {
  if (!value || typeof value !== 'string') return null;
  
  // 过滤掉包含CSS、HTML或过长的内容
  if (value.includes('css') || 
      value.includes('webkit') || 
      value.includes('background') ||
      value.includes('margin') ||
      value.includes('padding') ||
      value.includes('<') ||
      value.length > 200) {
    return null;
  }
  
  // 提取简短的有用信息
  const lines = value.split('\n').filter(line => 
    line.trim().length > 0 && 
    line.trim().length < 100 &&
    !line.includes('css') &&
    !line.includes('webkit')
  );
  
  if (lines.length > 0) {
    return lines[0].trim();
  }
  
  return null;
}

// 如果直接运行此脚本
if (require.main === module) {
  showResults();
}

export { showResults };