#!/usr/bin/env ts-node

/**
 * 增强版：2次加载并爬取所有专业详情
 * 改进数据提取逻辑，确保获取完整的语言要求、申请时间、课程设置等信息
 */

import puppeteer, { Browser, Page } from 'puppeteer';
import fs from 'fs';
import path from 'path';

interface MajorBasicInfo {
  id: string;
  title: string;
  university: string;
  detailUrl: string;
  ranking?: any;
  location?: string;
  category?: string;
}

interface MajorDetailInfo extends MajorBasicInfo {
  projectInfo?: any;
  applicationRequirements?: any;
  curriculum?: any;
  additionalInfo?: any;
  metadata?: any;
}

async function scrapeWithEnhancedExtraction() {
  console.log('🚀 开始执行增强版2次加载并爬取所有专业详情...\n');

  let browser: Browser | null = null;
  let page: Page | null = null;
  const allMajors: MajorDetailInfo[] = [];

  try {
    // 启动浏览器
    browser = await puppeteer.launch({
      headless: false, // 设置为false以便观察
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-web-security'
      ],
      defaultViewport: {
        width: 375,
        height: 812,
        isMobile: true,
        hasTouch: true
      }
    });

    page = await browser.newPage();
    
    // 设置移动端用户代理
    await page.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 14_7_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.1.2 Mobile/15E148 Safari/604.1');

    console.log('📱 访问专业列表页面...');
    await page.goto('https://m.compassedu.hk/major/0/1', { 
      waitUntil: 'domcontentloaded',
      timeout: 60000 
    });

    // 等待页面加载
    await new Promise(resolve => setTimeout(resolve, 5000));

    // 获取初始专业数量
    let currentCount = await page.evaluate(() => {
      return document.querySelectorAll('a[href*="/majr/"]').length;
    });
    
    console.log(`📊 初始专业数量: ${currentCount}`);

    // 执行2次加载
    for (let i = 1; i <= 2; i++) {
      console.log(`\n🔄 第 ${i} 次加载...`);
      
      // 尝试调用loadMore函数
      const loadResult = await page.evaluate(() => {
        try {
          if (typeof (window as any).loadMore === 'function') {
            (window as any).loadMore();
            return { success: true, method: 'loadMore函数' };
          } else {
            // 如果没有loadMore函数，尝试滚动触发
            window.scrollTo(0, document.body.scrollHeight);
            window.dispatchEvent(new Event('scroll', { bubbles: true }));
            return { success: true, method: '滚动触发' };
          }
        } catch (error) {
          return { success: false, error: String(error) };
        }
      });

      console.log(`   加载方式: ${loadResult.method}`);
      
      // 等待内容加载
      await new Promise(resolve => setTimeout(resolve, 4000));
      
      // 检查新的专业数量
      const newCount = await page.evaluate(() => {
        return document.querySelectorAll('a[href*="/majr/"]').length;
      });
      
      if (newCount > currentCount) {
        console.log(`   ✅ 成功加载 ${newCount - currentCount} 个新专业 (总数: ${newCount})`);
        currentCount = newCount;
      } else {
        console.log(`   ❌ 无新专业加载 (总数: ${newCount})`);
      }
    }

    console.log(`\n📋 2次加载完成，总共获得 ${currentCount} 个专业`);

    // 提取所有专业的基本信息
    console.log('\n📝 提取专业列表...');
    const majorsList = await page.evaluate(() => {
      const majorsData: any[] = [];
      const majorElements = document.querySelectorAll('a[href*="/majr/"]');
      
      majorElements.forEach((element, index) => {
        try {
          const linkElement = element as HTMLAnchorElement;
          const href = linkElement.getAttribute('href');
          if (!href) return;

          const detailUrl = href.startsWith('http') ? href : `https://m.compassedu.hk${href}`;
          const idMatch = href.match(/\/majr\/(\d+)/);
          const id = idMatch ? idMatch[1] : `major_${index}`;

          const container = linkElement.closest('[class*="item"], [class*="card"], li, .major, .program') || linkElement;
          
          // 提取专业标题
          let title = '';
          const titleSelectors = ['[class*="title"]', '[class*="name"]', 'h1', 'h2', 'h3', 'h4'];
          for (const selector of titleSelectors) {
            const titleEl = container.querySelector(selector);
            if (titleEl && titleEl.textContent?.trim()) {
              title = titleEl.textContent.trim();
              break;
            }
          }
          if (!title) {
            title = linkElement.textContent?.trim() || '';
          }

          // 提取大学名称
          let university = '';
          if (title) {
            const universityPatterns = [
              /^([^·]+)·/,
              /^([^-]+)-/,
              /^([^：]+)：/,
              /^([^:]+):/,
              /^(.*?学院)/,
              /^(.*?大学)/,
              /^(.*?理工)/,
            ];
            
            for (const pattern of universityPatterns) {
              const match = title.match(pattern);
              if (match && match[1]) {
                university = match[1].trim();
                break;
              }
            }
          }

          if (title && detailUrl) {
            majorsData.push({
              id,
              title,
              university: university || '未知大学',
              detailUrl
            });
          }
        } catch (error) {
          console.error('提取专业信息时出错:', error);
        }
      });

      return majorsData;
    });

    console.log(`📊 成功提取 ${majorsList.length} 个专业的基本信息`);

    // 爬取每个专业的详细信息
    console.log('\n🔍 开始爬取专业详情...');
    
    for (let i = 0; i < majorsList.length; i++) {
      const major = majorsList[i];
      console.log(`\n[${i + 1}/${majorsList.length}] 正在处理: ${major.title}`);
      
      try {
        // 导航到详情页
        await page.goto(major.detailUrl, { 
          waitUntil: 'domcontentloaded',
          timeout: 30000 
        });
        
        // 等待页面加载
        await new Promise(resolve => setTimeout(resolve, 3000));
        
        // 滚动加载完整内容
        await page.evaluate(() => {
          window.scrollTo(0, document.body.scrollHeight);
        });
        await new Promise(resolve => setTimeout(resolve, 2000));

        // 增强的详细信息提取
        const detailInfo = await page.evaluate((basic) => {
          const result: any = { ...basic };
          
          result.projectInfo = {};
          result.applicationRequirements = { languageRequirements: [] };
          result.curriculum = { coreSubjects: [], specializations: [], electiveSubjects: [] };
          result.additionalInfo = {};

          // 获取页面所有文本内容
          const pageText = document.body.textContent || '';
          const pageHtml = document.body.innerHTML || '';

          console.log('页面文本长度:', pageText.length);

          // 增强的文本查找函数
          const findTextByKeywords = (keywords: string[], options: { 
            maxLength?: number, 
            multiLine?: boolean,
            caseSensitive?: boolean 
          } = {}): string => {
            const { maxLength = 200, multiLine = false, caseSensitive = false } = options;
            
            for (const keyword of keywords) {
              // 1. 在页面文本中查找
              const flags = caseSensitive ? 'g' : 'gi';
              const pattern = multiLine 
                ? new RegExp(keyword + '[：:：\\s]*([\\s\\S]{1,' + maxLength + '})', flags)
                : new RegExp(keyword + '[：:：\\s]*([^\\n\\r]{1,' + maxLength + '})', flags);
              
              const match = pageText.match(pattern);
              if (match && match[1]) {
                const text = match[1].trim();
                if (text && text !== keyword && text.length > 2) {
                  return text;
                }
              }

              // 2. 在DOM元素中查找
              const elements = document.querySelectorAll('*');
              for (let i = 0; i < elements.length; i++) {
                const el = elements[i];
                const text = el.textContent || '';
                if (text.includes(keyword) && text.length < 500) {
                  // 查找相邻元素或子元素中的值
                  const parent = el.parentElement;
                  if (parent) {
                    const siblings = Array.from(parent.children);
                    const index = siblings.indexOf(el as Element);
                    
                    // 检查下一个兄弟元素
                    if (index >= 0 && index < siblings.length - 1) {
                      const nextSibling = siblings[index + 1] as Element;
                      const value = nextSibling.textContent?.trim();
                      if (value && value !== keyword && value.length > 2 && value.length < maxLength) {
                        return value;
                      }
                    }
                    
                    // 检查子元素
                    const children = Array.from(el.children);
                    for (const child of children) {
                      const childText = child.textContent?.trim();
                      if (childText && childText !== keyword && childText.length > 2 && childText.length < maxLength) {
                        return childText;
                      }
                    }
                  }
                  
                  // 从当前元素文本中提取
                  const cleanText = text.replace(keyword, '').trim();
                  if (cleanText && cleanText.length > 2 && cleanText.length < maxLength) {
                    return cleanText;
                  }
                }
              }
            }
            
            return '';
          };

          // 专门的语言要求提取函数
          const extractLanguageRequirements = (): any[] => {
            const requirements: any[] = [];
            
            // 查找语言要求相关的文本
            const languageKeywords = [
              '语言要求', '英语要求', 'Language Requirements', 'English Requirements',
              'TOEFL', 'IELTS', 'GRE', 'GMAT', 'PTE', 'Duolingo'
            ];
            
            let languageText = '';
            for (const keyword of languageKeywords) {
              const text = findTextByKeywords([keyword], { maxLength: 500, multiLine: true });
              if (text && text.length > languageText.length) {
                languageText = text;
              }
            }
            
            // 如果没找到，尝试在整个页面中搜索分数模式
            if (!languageText) {
              const scorePatterns = [
                /TOEFL[：:\s]*(\d+)/gi,
                /IELTS[：:\s]*(\d+\.?\d*)/gi,
                /GRE[：:\s]*(\d+)/gi,
                /GMAT[：:\s]*(\d+)/gi,
                /PTE[：:\s]*(\d+)/gi,
                /Duolingo[：:\s]*(\d+)/gi
              ];
              
              for (const pattern of scorePatterns) {
                const matches = pageText.match(pattern);
                if (matches) {
                  languageText += matches.join(' ') + ' ';
                }
              }
            }
            
            console.log('语言要求文本:', languageText);
            
            if (languageText) {
              // TOEFL
              const toeflMatches = languageText.match(/TOEFL[：:\s]*(\d+)/gi);
              if (toeflMatches) {
                toeflMatches.forEach(match => {
                  const scoreMatch = match.match(/(\d+)/);
                  if (scoreMatch) {
                    requirements.push({
                      type: 'TOEFL',
                      required: true,
                      minScore: scoreMatch[1]
                    });
                  }
                });
              }
              
              // IELTS
              const ieltsMatches = languageText.match(/IELTS[：:\s]*(\d+\.?\d*)/gi);
              if (ieltsMatches) {
                ieltsMatches.forEach(match => {
                  const scoreMatch = match.match(/(\d+\.?\d*)/);
                  if (scoreMatch) {
                    requirements.push({
                      type: 'IELTS',
                      required: true,
                      minScore: scoreMatch[1]
                    });
                  }
                });
              }
              
              // GRE
              const greMatches = languageText.match(/GRE[：:\s]*(\d+)/gi);
              if (greMatches) {
                greMatches.forEach(match => {
                  const scoreMatch = match.match(/(\d+)/);
                  if (scoreMatch) {
                    requirements.push({
                      type: 'GRE',
                      required: true,
                      minScore: scoreMatch[1]
                    });
                  }
                });
              }
              
              // GMAT
              const gmatMatches = languageText.match(/GMAT[：:\s]*(\d+)/gi);
              if (gmatMatches) {
                gmatMatches.forEach(match => {
                  const scoreMatch = match.match(/(\d+)/);
                  if (scoreMatch) {
                    requirements.push({
                      type: 'GMAT',
                      required: true,
                      minScore: scoreMatch[1]
                    });
                  }
                });
              }
              
              // PTE
              const pteMatches = languageText.match(/PTE[：:\s]*(\d+)/gi);
              if (pteMatches) {
                pteMatches.forEach(match => {
                  const scoreMatch = match.match(/(\d+)/);
                  if (scoreMatch) {
                    requirements.push({
                      type: 'PTE',
                      required: true,
                      minScore: scoreMatch[1]
                    });
                  }
                });
              }
              
              // Duolingo
              const duolingoMatches = languageText.match(/Duolingo[：:\s]*(\d+)/gi);
              if (duolingoMatches) {
                duolingoMatches.forEach(match => {
                  const scoreMatch = match.match(/(\d+)/);
                  if (scoreMatch) {
                    requirements.push({
                      type: 'Duolingo',
                      required: true,
                      minScore: scoreMatch[1]
                    });
                  }
                });
              }
            }
            
            return requirements;
          };

          // 专门的课程提取函数
          const extractCourses = (): { core: string[], elective: string[], description: string } => {
            const courses = { core: [] as string[], elective: [] as string[], description: '' };
            
            // 查找课程相关的文本
            const curriculumKeywords = [
              '课程设置', '课程安排', '学习内容', 'Curriculum', 'Courses',
              '核心课程', 'Core Courses', '必修课程', 'Required Courses',
              '选修课程', 'Elective Courses', '选修课', 'Electives'
            ];
            
            let curriculumText = findTextByKeywords(curriculumKeywords, { maxLength: 1000, multiLine: true });
            
            // 如果没找到，尝试查找包含课程名称的段落
            if (!curriculumText) {
              const coursePatterns = [
                /课程[：:：\s]*([^。]{20,200})/g,
                /学习[：:：\s]*([^。]{20,200})/g,
                /包括[：:：\s]*([^。]{20,200})/g
              ];
              
              for (const pattern of coursePatterns) {
                const matches = pageText.match(pattern);
                if (matches) {
                  curriculumText += matches.join(' ') + ' ';
                }
              }
            }
            
            console.log('课程文本:', curriculumText.substring(0, 200));
            
            if (curriculumText) {
              courses.description = curriculumText;
              
              // 提取具体课程名称
              const courseNamePatterns = [
                /([A-Z][a-zA-Z\s]+(?:Course|课程|科目))/g,
                /([A-Z][a-zA-Z\s]{5,30})/g,
                /([\u4e00-\u9fa5]{3,15}(?:课程|科目|学|论|法|析|理|计|管|设|工|技|方|策|统|研|究|发|展|应|用))/g
              ];
              
              for (const pattern of courseNamePatterns) {
                const matches = curriculumText.match(pattern);
                if (matches) {
                  matches.forEach(match => {
                    const course = match.trim();
                    if (course.length > 3 && course.length < 50) {
                      if (curriculumText.includes('核心') || curriculumText.includes('必修') || curriculumText.includes('Core')) {
                        if (!courses.core.includes(course)) {
                          courses.core.push(course);
                        }
                      } else {
                        if (!courses.elective.includes(course)) {
                          courses.elective.push(course);
                        }
                      }
                    }
                  });
                }
              }
            }
            
            return courses;
          };

          // 提取项目信息
          result.projectInfo.direction = findTextByKeywords([
            '专业方向', '研究方向', '学习方向', '细分方向', 'Specialization', 'Track', 'Concentration'
          ]);

          result.projectInfo.category = findTextByKeywords([
            'STEM', '项目类别', '专业类别', '学科类别', 'Category', 'Program Type'
          ]);

          result.projectInfo.admissionTime = findTextByKeywords([
            '入学时间', '开学时间', '入学季', '开课时间', 'Start Date', 'Intake', '秋季', '春季', '夏季'
          ]);

          result.projectInfo.duration = findTextByKeywords([
            '项目时长', '学制', '课程时长', '学习时间', 'Duration', 'Length', '个月', '年', 'months', 'years'
          ]);

          result.projectInfo.tuition = findTextByKeywords([
            '学费', '费用', '总费用', 'Tuition', 'Fee', 'Cost', '美元', '英镑', '欧元', '$', '£', '€'
          ]);

          const sizeText = findTextByKeywords([
            '项目规模', '班级规模', '学生人数', 'Class Size', 'Cohort Size', '人数'
          ]);
          if (sizeText) {
            const sizeMatch = sizeText.match(/(\d+)/);
            if (sizeMatch) {
              result.projectInfo.programSize = parseInt(sizeMatch[1]);
            }
          }

          const gpaText = findTextByKeywords([
            '平均GPA', '平均绩点', '录取GPA', 'Average GPA', 'GPA', '绩点'
          ]);
          if (gpaText) {
            const gpaMatch = gpaText.match(/(\d+\.?\d*)/);
            if (gpaMatch) {
              result.projectInfo.averageGPA = parseFloat(gpaMatch[1]);
            }
          }

          // 提取申请要求
          result.applicationRequirements.academicRequirements = findTextByKeywords([
            '学术要求', '申请要求', '入学要求', 'Academic Requirements', 'Admission Requirements', '背景要求'
          ], { maxLength: 500 });

          // 使用增强的语言要求提取
          result.applicationRequirements.languageRequirements = extractLanguageRequirements();

          result.applicationRequirements.applicationDeadlines = findTextByKeywords([
            '申请截止', '截止时间', '申请时间', 'Application Deadline', 'Deadline', '截止日期', '申请截止日期'
          ]);

          result.applicationRequirements.additionalRequirements = findTextByKeywords([
            '其他要求', '额外要求', '补充要求', 'Additional Requirements', '推荐信', '个人陈述', 'Personal Statement'
          ], { maxLength: 300 });

          // 使用增强的课程提取
          const courseInfo = extractCourses();
          result.curriculum.coreSubjects = courseInfo.core;
          result.curriculum.electiveSubjects = courseInfo.elective;
          result.curriculum.description = courseInfo.description;

          const specializationText = findTextByKeywords([
            '细分方向', '专业方向', '研究方向', 'Specializations', 'Tracks', 'Concentrations'
          ], { maxLength: 300 });
          
          if (specializationText) {
            const specs = specializationText.split(/[,，、;；]/).map(s => s.trim()).filter(s => s.length > 0 && s.length < 100);
            result.curriculum.specializations = specs.slice(0, 10);
          }

          // 提取其他信息
          result.additionalInfo.programDescription = findTextByKeywords([
            '项目简介', '专业介绍', '项目介绍', 'Program Description', 'Overview', '项目概述'
          ], { maxLength: 500, multiLine: true });

          result.additionalInfo.careerProspects = findTextByKeywords([
            '就业前景', '职业发展', '就业方向', 'Career Prospects', 'Career Opportunities', '就业情况'
          ], { maxLength: 300 });

          result.additionalInfo.applicationTips = findTextByKeywords([
            '申请建议', '申请提示', '申请攻略', 'Application Tips', 'Application Advice', '申请指南'
          ], { maxLength: 300 });

          // 添加元数据
          result.metadata = {
            scrapedAt: new Date().toISOString(),
            sourceUrl: window.location.href,
            extractionMethod: 'enhanced_scraper_v2_improved',
            pageTextLength: pageText.length,
            pageHtmlLength: pageHtml.length
          };

          return result;
        }, major);

        allMajors.push(detailInfo);
        console.log(`   ✅ 成功提取详情 (语言要求: ${detailInfo.applicationRequirements?.languageRequirements?.length || 0}, 核心课程: ${detailInfo.curriculum?.coreSubjects?.length || 0})`);
        
        // 延迟避免被反爬虫
        await new Promise(resolve => setTimeout(resolve, 2000));
        
      } catch (error) {
        console.error(`   ❌ 提取失败: ${error}`);
        // 添加基本信息，即使详情提取失败
        allMajors.push({
          ...major,
          metadata: {
            scrapedAt: new Date().toISOString(),
            sourceUrl: major.detailUrl,
            extractionMethod: 'enhanced_scraper_v2_improved',
            error: String(error)
          }
        });
      }
    }

    // 生成文件
    console.log('\n📁 生成输出文件...');
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const outputDir = path.join(__dirname, 'scraped_data');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    // JSON文件
    const jsonFile = path.join(outputDir, `majors_2loads_enhanced_${timestamp}.json`);
    fs.writeFileSync(jsonFile, JSON.stringify(allMajors, null, 2), 'utf8');
    
    // CSV文件
    const csvFile = path.join(outputDir, `majors_2loads_enhanced_${timestamp}.csv`);
    const csvHeaders = [
      'ID', '专业名称', '大学', '详情链接', '专业方向', '项目时长', '学费', 
      'TOEFL要求', 'IELTS要求', 'GRE要求', 'GMAT要求', '申请截止时间', 
      '核心课程数量', '选修课程数量', '课程描述长度'
    ];
    let csvContent = csvHeaders.join(',') + '\n';
    
    allMajors.forEach(major => {
      const langReqs = major.applicationRequirements?.languageRequirements || [];
      const toefl = langReqs.find((req: any) => req.type === 'TOEFL')?.minScore || '';
      const ielts = langReqs.find((req: any) => req.type === 'IELTS')?.minScore || '';
      const gre = langReqs.find((req: any) => req.type === 'GRE')?.minScore || '';
      const gmat = langReqs.find((req: any) => req.type === 'GMAT')?.minScore || '';
      
      const row = [
        major.id || '',
        `"${(major.title || '').replace(/"/g, '""')}"`,
        `"${(major.university || '').replace(/"/g, '""')}"`,
        major.detailUrl || '',
        `"${(major.projectInfo?.direction || '').replace(/"/g, '""')}"`,
        `"${(major.projectInfo?.duration || '').replace(/"/g, '""')}"`,
        `"${(major.projectInfo?.tuition || '').replace(/"/g, '""')}"`,
        toefl,
        ielts,
        gre,
        gmat,
        `"${(major.applicationRequirements?.applicationDeadlines || '').replace(/"/g, '""')}"`,
        major.curriculum?.coreSubjects?.length || 0,
        major.curriculum?.electiveSubjects?.length || 0,
        major.curriculum?.description?.length || 0
      ];
      csvContent += row.join(',') + '\n';
    });
    
    fs.writeFileSync(csvFile, csvContent, 'utf8');

    // 详细统计报告
    const reportFile = path.join(outputDir, `report_2loads_enhanced_${timestamp}.txt`);
    let reportContent = `CompassEdu专业爬取报告 (增强版2次加载)\n`;
    reportContent += `生成时间: ${new Date().toLocaleString('zh-CN')}\n`;
    reportContent += `==========================================\n\n`;
    reportContent += `📊 基本统计:\n`;
    reportContent += `- 加载次数: 2次\n`;
    reportContent += `- 总专业数: ${allMajors.length}\n`;
    reportContent += `- 成功提取详情: ${allMajors.filter(m => !m.metadata?.error).length}\n`;
    reportContent += `- 提取失败: ${allMajors.filter(m => m.metadata?.error).length}\n\n`;

    // 数据质量统计
    const hasLanguageReqs = allMajors.filter(m => m.applicationRequirements?.languageRequirements?.length > 0).length;
    const hasDeadlines = allMajors.filter(m => m.applicationRequirements?.applicationDeadlines && m.applicationRequirements.applicationDeadlines !== '-').length;
    const hasCoreSubjects = allMajors.filter(m => m.curriculum?.coreSubjects?.length > 0).length;
    const hasElectiveSubjects = allMajors.filter(m => m.curriculum?.electiveSubjects?.length > 0).length;
    const hasCurriculumDesc = allMajors.filter(m => m.curriculum?.description && m.curriculum.description.length > 50).length;

    reportContent += `📈 数据质量分析:\n`;
    reportContent += `- 包含语言要求: ${hasLanguageReqs}/${allMajors.length} (${Math.round(hasLanguageReqs/allMajors.length*100)}%)\n`;
    reportContent += `- 包含申请截止时间: ${hasDeadlines}/${allMajors.length} (${Math.round(hasDeadlines/allMajors.length*100)}%)\n`;
    reportContent += `- 包含核心课程: ${hasCoreSubjects}/${allMajors.length} (${Math.round(hasCoreSubjects/allMajors.length*100)}%)\n`;
    reportContent += `- 包含选修课程: ${hasElectiveSubjects}/${allMajors.length} (${Math.round(hasElectiveSubjects/allMajors.length*100)}%)\n`;
    reportContent += `- 包含课程描述: ${hasCurriculumDesc}/${allMajors.length} (${Math.round(hasCurriculumDesc/allMajors.length*100)}%)\n\n`;

    // 语言要求统计
    const langStats = new Map<string, number>();
    allMajors.forEach(major => {
      const langReqs = major.applicationRequirements?.languageRequirements || [];
      langReqs.forEach((req: any) => {
        const count = langStats.get(req.type) || 0;
        langStats.set(req.type, count + 1);
      });
    });

    if (langStats.size > 0) {
      reportContent += `🗣️ 语言要求统计:\n`;
      Array.from(langStats.entries())
        .sort((a, b) => b[1] - a[1])
        .forEach(([type, count]) => {
          reportContent += `- ${type}: ${count} 个专业\n`;
        });
      reportContent += '\n';
    }

    // 按大学统计
    const universityStats = new Map<string, number>();
    allMajors.forEach(major => {
      const count = universityStats.get(major.university) || 0;
      universityStats.set(major.university, count + 1);
    });
    
    reportContent += `🏫 按大学分组:\n`;
    Array.from(universityStats.entries())
      .sort((a, b) => b[1] - a[1])
      .forEach(([university, count], index) => {
        reportContent += `${index + 1}. ${university}: ${count} 个专业\n`;
      });

    // 示例专业详情
    reportContent += `\n📋 示例专业详情 (前2个):\n`;
    allMajors.slice(0, 2).forEach((major, index) => {
      reportContent += `\n${index + 1}. ${major.title} - ${major.university}\n`;
      reportContent += `   详情链接: ${major.detailUrl}\n`;
      if (major.projectInfo?.direction) reportContent += `   专业方向: ${major.projectInfo.direction}\n`;
      if (major.projectInfo?.duration) reportContent += `   项目时长: ${major.projectInfo.duration}\n`;
      if (major.projectInfo?.tuition) reportContent += `   学费: ${major.projectInfo.tuition}\n`;
      if (major.applicationRequirements?.languageRequirements?.length) {
        reportContent += `   语言要求: ${major.applicationRequirements.languageRequirements.map((req: any) => `${req.type}:${req.minScore}`).join(', ')}\n`;
      }
      if (major.applicationRequirements?.applicationDeadlines) {
        reportContent += `   申请截止: ${major.applicationRequirements.applicationDeadlines}\n`;
      }
      if (major.curriculum?.coreSubjects?.length) {
        reportContent += `   核心课程: ${major.curriculum.coreSubjects.slice(0, 3).join(', ')}${major.curriculum.coreSubjects.length > 3 ? '...' : ''}\n`;
      }
    });

    fs.writeFileSync(reportFile, reportContent, 'utf8');

    console.log('\n🎉 增强版爬取完成!');
    console.log(`📊 总共处理 ${allMajors.length} 个专业`);
    console.log(`📁 输出目录: ${outputDir}`);
    console.log(`📄 生成的文件:`);
    console.log(`   - JSON详情: ${path.basename(jsonFile)}`);
    console.log(`   - CSV摘要: ${path.basename(csvFile)}`);
    console.log(`   - 统计报告: ${path.basename(reportFile)}`);
    
    console.log(`\n📈 数据质量提升:`);
    console.log(`   - 语言要求: ${hasLanguageReqs}/${allMajors.length} (${Math.round(hasLanguageReqs/allMajors.length*100)}%)`);
    console.log(`   - 申请截止时间: ${hasDeadlines}/${allMajors.length} (${Math.round(hasDeadlines/allMajors.length*100)}%)`);
    console.log(`   - 核心课程: ${hasCoreSubjects}/${allMajors.length} (${Math.round(hasCoreSubjects/allMajors.length*100)}%)`);

  } catch (error) {
    console.error('❌ 爬取过程中出现错误:', error);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

// 运行增强版爬取
scrapeWithEnhancedExtraction().catch(console.error);